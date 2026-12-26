# ACI 入門

Cisco ACI（データセンターの SDN）を、はじめての人が 1 段ずつ確かめながら組み立てるお題です。どのお題も同じ機器（APIC 1 台・スパイン 2 台・リーフ 2 台・サーバー 4〜5 台）を使い、前のお題の完成形が次のお題の出発点になります。細かい機能より「なぜ届くのか・なぜ届かないのか」を自分の目で確かめることを大事にします。構築のお題 66〜70、障害対応のお題 71（71-1〜71-5）。ここを終えてから、次の データセンター（ACI） タブ（お題 72〜83）に進んでください。

確かめる項目は、このタブには書かず「試験項目一覧\_ACI入門.xlsx」（Excel、お題ごとのシート）にまとめています。正常系 33・セキュリティ 7・故障試験 3・直したあとの確認 5、合わせて 48 件。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 66 ACI 入門 ① ファブリックを立ち上げる | スイッチの登録（Fabric Membership）、BGP ルートリフレクター、Topology と LLDP・IS-IS の確認 | APIC・スパイン 2 台・リーフ 2 台 | ★ | 30 分 |
| 67 ACI 入門 ② 論理の部品をつくる | Tenant・VRF・BD・Application Profile・EPG。作っただけではサーバーがつながらないことを確かめる | APIC、Tenants タブ | ★ | 30 分 |
| 68 ACI 入門 ③ サーバーをつなぐ | VLAN プール → ドメイン → AAEP → ポリシーグループ → ポート、EPG のドメインとスタティックポート | APIC、Access Policies、サーバー 4 台 | ★★ | 1 時間 |
| 69 ACI 入門 ④ コントラクトで EPG の間を開ける | Filter・Contract・Provider と Consumer、WEB → AP は HTTP・AP → DB は MySQL・WEB → DB は止める | APIC、Contracts、show zoning-rule | ★★ | 1 時間 |
| 70 ACI 入門 ⑤ BD と EPG のちがいを確かめる | 1 つの BD に 2 つの EPG、同じサブネットでも EPG がちがえば止まる、Intra EPG Isolation | APIC、EPG、サーバー 5 台 | ★★ | 45 分 |
| 71 障害対応 ACI 入門 | 申告 5 件：VLAN がプールの外、EPG のドメインの付け忘れ、BD のサブネットの消し忘れ、Provider と Consumer の逆、ポートの範囲のまちがい | お題 70 の構成（障害入り） | ★★ | 1 時間 |

## ACI のしくみ（はじめに読む）

### 機器の役割

| 機器 | 役割 | ふつうのネットワークでいうと |
| --- | --- | --- |
| APIC | 設定を受け付けて、スイッチに配る係（コントローラー）。通信の通り道ではない。APIC が止まってもサーバーどうしの通信は続く | 全部のスイッチの設定をまとめて書く管理サーバー |
| リーフ | サーバーをつなぐスイッチ。ゲートウェイ（サーバーの .1）もリーフが持つ | アクセススイッチとコアの SVI をいっしょにしたもの |
| スパイン | リーフどうしをつなぐスイッチ。サーバーはつながない | コアスイッチ（ただし L2 も L3 もリーフの間を運ぶだけ） |

線のつなぎ方の決まり：すべてのリーフがすべてのスパインにつながります。リーフどうし・スパインどうしはつなぎません。どのサーバーからどのサーバーへも「リーフ → スパイン → リーフ」の 2 ホップで届きます。リーフとスパインの間は IS-IS（ACI が自動で設定）で、どの線を使っても届くようになっています。

### スイッチに設定を打たない

Catalyst では 1 台ずつ CLI で設定を打ちます。ACI では、スイッチに設定を打ちません。APIC の画面で「どのサーバーをどのグループに入れ、グループの間で何を通すか」を決めると、APIC が必要なリーフに必要な設定を配ります。リーフの CLI は show コマンドで確かめるためだけに使います。

### 論理の部品

| 部品 | 意味 | Catalyst でいうと |
| --- | --- | --- |
| Tenant（テナント） | 設定の入れ物。お客さんや部署ごとに分ける | ― |
| VRF | ルーティングテーブル。この中のサブネットどうしは経路がある | VRF |
| BD（ブリッジドメイン） | L2 の広がり（ブロードキャストが届く範囲）。サブネットとゲートウェイ（.1）をここに置く | VLAN と SVI |
| Application Profile | EPG をまとめる入れ物（アプリごとに 1 つ） | ― |
| EPG | 同じルールを当てるサーバーのグループ。サーバーのポートと VLAN を EPG に結びつける | 「この VLAN のこのポート」と、そこに当てる ACL の単位 |
| Contract（コントラクト） | EPG の間で通してよい通信。Filter（プロトコルとポート番号）を入れて作る | ACL の permit |

大事な決まり：同じ EPG の中は自由に通信できます。別の EPG の間は、コントラクトで許したものしか通りません（VRF の Policy Control Enforcement が enforced のとき。既定はこれ）。Catalyst の「VLAN の間は SVI があれば全部通る」とは逆です。

### サーバーのポートを使えるようにする（アクセスポリシー）

リーフのポートにサーバーをつないだだけでは、ACI はそのポートで何の VLAN を使ってよいか知りません。次の順に決めておきます（Fabric › Access Policies）。

| 順番 | 部品 | 決めること |
| --- | --- | --- |
| 1 | VLAN プール | 使ってよい VLAN 番号の範囲 |
| 2 | ドメイン（Physical Domain） | VLAN プールに名前を付けたもの。EPG はドメインを通してプールを使う |
| 3 | AAEP | ドメインの束。ポートとドメインの橋渡し |
| 4 | インターフェースポリシーグループ | ポートの設定のひな形（アクセスポートか、ポートチャネルか）。AAEP をここに付ける |
| 5 | インターフェースセレクター | どのリーフの、どのポートにポリシーグループを当てるか |

テナントの側では、EPG に「ドメイン」と「スタティックポート（どのリーフのどのポートに、どの VLAN で）」を付けます。EPG のドメイン → AAEP → ポートとつながって、VLAN がプールの中にあるときだけ、リーフにその EPG が作られます。どこかが欠けると、フォルト F0467（展開の失敗）が出ます。

### 確かめるときに使う画面とコマンド

| 見たいこと | APIC の画面 | リーフ・スパインのコマンド |
| --- | --- | --- |
| スイッチがファブリックに入ったか | Fabric › Inventory › Fabric Membership・Topology | show lldp neighbors、show isis adjacency vrf overlay-1 |
| 設定のまちがい | System › Faults（各テナント・EPG の Faults タブも） | ― |
| EPG がリーフに作られたか | EPG の Static Ports（Status が deployed か） | show vlan extended |
| サーバーをどこで覚えたか | Operations › EP Tracker | show endpoint（リーフ）、show coop internal info ip-db（スパイン） |
| ゲートウェイがあるか | BD の Subnets | show ip interface brief vrf TENANT01:VRF01 |
| どの通信を通すか | EPG の Contracts | show zoning-rule |

サーバー（Linux）では、ping のほかに、curl -s -m 3 http://相手/（Web）と timeout 3 bash -c "</dev/tcp/相手/3306"; echo rc=$?（MySQL のポート）で確かめます。rc=0 なら届いた、rc=124 なら時間切れ（途中で止められた）です。

## 共通の構成（お題 66〜71）

&#91;embedded content: ACI 入門の構成 · スパイン 2・リーフ 2・APIC とサーバーの置き場所\]

### 機器と配線

機器：APIC1・SPINE201・SPINE202・LEAF101・LEAF102（パレットの ACI）、WEB1・WEB2・AP1・DB1（サーバー、Linux）、お題 70 から MNT1（保守用のサーバー）。各お題のテンプレートを開くと、配線はすべてそろっています。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | APIC1 | eth2-1 ・ eth2-2 | LEAF101 ・ LEAF102 | Ethernet1/24 |
| 2 | LEAF101 | Ethernet1/49 ・ 1/50 | SPINE201 ・ SPINE202 | Ethernet1/1 |
| 3 | LEAF102 | Ethernet1/49 ・ 1/50 | SPINE201 ・ SPINE202 | Ethernet1/2 |
| 4 | LEAF101 | Ethernet1/1 ・ 1/2 ・ 1/3 | WEB1 ・ AP1 ・ MNT1 | Ethernet0 |
| 5 | LEAF102 | Ethernet1/1 ・ 1/2 | WEB2 ・ DB1 | Ethernet0 |

### アドレス

| 機器 | IP アドレス | ゲートウェイ | 待ち受け |
| --- | --- | --- | --- |
| WEB1 ・ WEB2 | 10.60.10.11 ・ 10.60.10.12（/24） | 10.60.10.1 | Web（TCP 80） |
| AP1 | 10.60.20.11/24 | 10.60.20.1 | Web（TCP 80） |
| DB1 | 10.60.30.11/24 | 10.60.30.1 | MySQL（TCP 3306） |
| MNT1（お題 70 から） | 10.60.10.50/24 | 10.60.10.1 | ― |

サーバーの設定（IP アドレス・ゲートウェイ・Web と MySQL）は済んでいます。ゲートウェイの 10.60.x.1 は、ACI の BD のサブネットとして作ります。

### パラメータシート

| 項目 | 値 | 使うお題 |
| --- | --- | --- |
| ノード登録 | LEAF101＝101 leaf101、LEAF102＝102 leaf102、SPINE201＝201 spine201、SPINE202＝202 spine202 | 66 |
| BGP Route Reflector | AS 65060、Route Reflector Nodes は 201・202 | 66 |
| テナント・VRF | TENANT01、VRF01（Policy Control Enforcement は enforced） | 67 |
| BD | BD-WEB 10.60.10.1/24、BD-AP 10.60.20.1/24、BD-DB 10.60.30.1/24（どれも VRF01・Unicast Routing） | 67 |
| Application Profile と EPG | AP-PROFILE01。EPG-WEB（BD-WEB）・EPG-AP（BD-AP）・EPG-DB（BD-DB） | 67 |
| VLAN プール | VLAN-POOL01（static、100〜199） | 68 |
| ドメイン・AAEP | Physical Domain PHYS-DOM01（VLAN-POOL01）、AAEP AAEP01（PHYS-DOM01） | 68 |
| ポリシーグループ | IPG-SRV（Leaf Access Port、AAEP01） | 68 |
| セレクター | LEAF101-SRV（Nodes 101、Interfaces 1-3、IPG-SRV）、LEAF102-SRV（Nodes 102、Interfaces 1-3、IPG-SRV） | 68 |
| スタティックポート | EPG-WEB：101 eth1/1 と 102 eth1/1、VLAN 110。EPG-AP：101 eth1/2、VLAN 120。EPG-DB：102 eth1/2、VLAN 130。どれも Access (Untagged) | 68 |
| フィルター | HTTP（tcp 80）、MYSQL（tcp 3306）、SSH（tcp 22）。icmp は common のものを使う | 69・70 |
| コントラクト | AP-SVC（HTTP）：EPG-AP が提供、EPG-WEB が利用。DB-SVC（MYSQL）：EPG-DB が提供、EPG-AP が利用 | 69 |
| 保守用 | EPG-MNT（BD-WEB、101 eth1/3、VLAN 150、Access (Untagged)）。MNT-SVC（SSH・icmp）：EPG-WEB が提供、EPG-MNT が利用。EPG-WEB の Intra EPG Isolation は Enforced | 70 |

## お題 66 ACI 入門 ① ファブリックを立ち上げる

テンプレート「お題 66 ACI 入門 ① ファブリックを立ち上げる（配置のみ）」を開きます。配線だけが済んでいて、APIC は初期状態（スイッチを 1 台も知らない）です。スイッチを APIC に登録して、ファブリック（ACI のスイッチの集まり）を作ります。

### やること

1. APIC1 をダブルクリックして APIC の画面を開く。Fabric › Inventory › Fabric Membership の Nodes Pending Registration（登録待ち）を見る
2. 登録待ちに出たスイッチを、パラメータシートの Node ID と名前で登録する（キャンバスの名前を見て、LEAF101 は 101 leaf101 のように）。全部登録するまでくり返す
3. System › System Settings › BGP Route Reflector で、AS 65060、ルートリフレクターにスパイン 201・202 を入れる
4. Fabric › Inventory › Topology と、LEAF101 の show lldp neighbors・show isis adjacency vrf overlay-1 で、どれとどれがつながっているかを確かめる
5. System › Faults が 0 件になれば完成。WEB1 からゲートウェイ（10.60.10.1）にはまだ届かないことも確かめておく

### つまずきやすい点

- 登録待ちには、APIC に直接つながっているリーフ（LEAF101・LEAF102）しか最初は出てこない。リーフを登録すると、その先のスパインが現れる
- Node ID は登録したあとに変えられない（変えるには登録を解除してやり直し）。キャンバスの名前とそろえる
- BGP ルートリフレクターを入れるまでは、System › Faults に F0467 warning（BGP ルートリフレクターが未設定）が出る。このお題では外部接続（L3Out）を使わないが、ACI を作るときは最初に入れておくもの

### 考えてみよう

答えは「解答例」タブのお題 66 の最後にあります。

1. 登録待ちに、スパインがリーフのあとに現れるのはなぜですか。
2. APIC の電源を切ると、サーバーどうしの通信はどうなると思いますか（お題 68 のあとで試してみてください）。

### 確かめる項目

確認項目は「試験項目一覧\_ACI入門.xlsx」の「お題 66」シートにあります。

## お題 67 ACI 入門 ② 論理の部品をつくる（Tenant・VRF・BD・AP・EPG）

テンプレート「お題 67 ACI 入門 ② 論理の部品をつくる（Tenant・VRF・BD・AP・EPG）」を開きます。お題 66 の完成形（スイッチの登録とルートリフレクターまで）から始めます。Web・AP・DB の 3 つのネットワークを入れる「論理の部品」を作ります。

### やること

1. Tenants › Add Tenant：TENANT01 を作る。同じ画面で VRF01 も作る
2. Networking › Bridge Domains：BD-WEB・BD-AP・BD-DB を作る（VRF は VRF01、Gateway IP は 10.60.10.1/24・10.60.20.1/24・10.60.30.1/24）
3. Application Profiles：AP-PROFILE01 を作り、その中に EPG-WEB（BD は BD-WEB）・EPG-AP（BD-AP）・EPG-DB（BD-DB）を作る
4. WEB1 から ping 10.60.10.1 を打つ。届かないことを確かめ、LEAF101 の show vlan extended と、Operations › EP Tracker（10.60.10.11 を検索）で理由を考える

### つまずきやすい点

- BD の Gateway IP は「ゲートウェイのアドレス/マスク」（10.60.10.1/24）で入れる。ネットワークアドレス（10.60.10.0/24）ではない
- EPG を作っても、それだけではどのポートとも結びついていない。リーフの show vlan extended に EPG が出てこないのはそのため（お題 68 でつなぐ）
- 名前に使えるのは英数字と _ . - : だけ（日本語や空白は使えない）

### 考えてみよう

1. BD と EPG を分けているのはなぜだと思いますか（お題 70 で確かめます）。
2. 作り終わってもフォルトが 0 件のままなのに、サーバーがゲートウェイに届かないのはなぜですか。

### 確かめる項目

確認項目は「試験項目一覧\_ACI入門.xlsx」の「お題 67」シートにあります。

## お題 68 ACI 入門 ③ サーバーをつなぐ（アクセスポリシーと EPG のポート）

テンプレート「お題 68 ACI 入門 ③ サーバーをつなぐ（アクセスポリシーと EPG のポート）」を開きます。お題 67 の完成形（Tenant・VRF・BD・EPG まで）から始めます。サーバーのポートを EPG に結びつけて、サーバーをネットワークにつなぎます。

### やること

1. Fabric › Access Policies で、VLAN プール（VLAN-POOL01、100〜199）→ Physical Domain（PHYS-DOM01）→ AAEP（AAEP01）→ ポリシーグループ（IPG-SRV、Leaf Access Port）→ セレクター（LEAF101-SRV・LEAF102-SRV）の順に作る
2. Tenants › TENANT01 の各 EPG で、Policy タブの Domains に PHYS-DOM01 を足し、Static Ports タブでポートを付ける（パラメータシートのとおり。Mode は Access (Untagged)）
3. WEB1 から、ゲートウェイ 10.60.10.1 と WEB2（10.60.10.12、別のリーフ）に ping が届くことを確かめる
4. WEB1 から AP1（10.60.20.11）には届かないことを確かめ、理由を考える
5. LEAF101 の show vlan extended・show endpoint、SPINE201 の show coop internal info ip-db、Operations › EP Tracker で、サーバーがどこで覚えられたかを見る

### つまずきやすい点

- アクセスポリシーは「作る順」が大事。あとの部品は前の部品を選んで作るので、前の部品がないと選べない
- EPG にドメインを付け忘れると、Static Ports の Status が failed になり、フォルト F0467（invalid-path）が出る
- Port Encap の VLAN が VLAN プールの範囲（100〜199）の外だと、F0467（invalid-vlan）になる
- サーバーはタグなし（VLAN を付けない）で送っているので、Mode は Access (Untagged)。Trunk にするとタグのないフレームは EPG に入らない
- WEB1 から AP1 に届かないのは故障ではない。別の EPG の間はコントラクトがないと通らない（お題 69 で開ける）

### 考えてみよう

1. WEB1 と WEB2 は別々のリーフにいるのに、同じサブネットとして ping が届きます。リーフの間をどうやって運ばれていると思いますか。
2. VLAN の番号（110）は、LEAF101 と LEAF102 の両方で同じにしました。片方だけ 111 にするとどうなると思いますか（試してみてください）。

### 確かめる項目

確認項目・セキュリティ試験・故障試験（スパインやリーフを止める）は「試験項目一覧\_ACI入門.xlsx」の「お題 68」シートにあります。

## お題 69 ACI 入門 ④ コントラクトで EPG の間を開ける（Filter・Subject・Provider と Consumer）

テンプレート「お題 69 ACI 入門 ④ コントラクトで EPG の間を開ける（Filter・Subject・Provider と Consumer）」を開きます。お題 68 の完成形（サーバーがつながり、EPG の間は通らない）から始めます。必要な通信だけをコントラクトで開けます。

### 要件

1. WEB → AP は HTTP（TCP 80）だけ
2. AP → DB は MySQL（TCP 3306）だけ
3. WEB → DB は通さない。DB や AP の側からは通信を始められない
4. ping は開けない（このお題では）

### やること

1. Contracts › Filters：HTTP（tcp、Destination Port 80）と MYSQL（tcp、3306）を作る
2. Contracts › Standard：AP-SVC（Filters は HTTP）と DB-SVC（Filters は MYSQL）を作る。Scope は VRF のまま
3. 各 EPG の Contracts タブで、Provided（サービスを出す側）と Consumed（使う側）を付ける：EPG-AP は AP-SVC を Provided・DB-SVC を Consumed、EPG-WEB は AP-SVC を Consumed、EPG-DB は DB-SVC を Provided
4. WEB1 から curl -s -m 3 http://10.60.20.11/、AP1 から DB1 の 3306、WEB1 から DB1 の 3306 を試す
5. LEAF101 の show zoning-rule で、コントラクトがリーフでどんなルールになったかを見る

### つまずきやすい点

- コントラクトの向きは「Consumer（使う側）→ Provider（出す側）」。逆に付けると、WEB から AP の Web には届かず、AP から WEB の Web に届いてしまう
- 戻りのパケット（AP1 から WEB1 への HTTP の返事）は、コントラクトを作るときに自動で許可される（Reverse Filter Ports）。戻り用のコントラクトはいらない
- ping を試して届かなくても、HTTP が通っていれば正しい（icmp を開けていない）。ACI では「ping が通らない＝つながっていない」とは限らない

### 考えてみよう

1. WEB → DB を止めるために、何も設定していません。なぜ止まるのですか。
2. Provider と Consumer を、Catalyst の ACL でいうとどう書くことになりますか。

### 変更課題

AP1 から WEB1・WEB2 の死活監視（ping）をすることになりました。AP から WEB へ ping だけが届くようにしてください（AP から WEB の HTTP や、DB から WEB には届かないまま）。

- 確かめ方：AP1 から 10.60.10.11・10.60.10.12 に ping が届く。AP1 から curl http://10.60.10.11 は 000（時間切れ）、DB1 から 10.60.10.11 への ping は届かない
- ヒント：icmp だけのコントラクトを作り、ping を受ける側（WEB）が提供・ping を打つ側（AP）が利用します

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_ACI入門.xlsx」の「お題 69」シートにあります。

## お題 70 ACI 入門 ⑤ BD と EPG のちがいを確かめる（1 つの BD に 2 つの EPG・Intra EPG Isolation）

テンプレート「お題 70 ACI 入門 ⑤ BD と EPG のちがいを確かめる（1 つの BD に 2 つの EPG・Intra EPG Isolation）」を開きます。お題 69 の完成形に、保守用の MNT1（10.60.10.50、LEAF101 eth1/3）を足した状態から始めます。MNT1 は WEB と同じサブネットですが、別の EPG に入れます。

### やること

1. EPG-MNT を作る（BD は BD-WEB、ドメインは PHYS-DOM01、Static Ports は 101 eth1/3・VLAN 150・Access (Untagged)）。MNT1 からゲートウェイ 10.60.10.1 には届き、同じサブネットの WEB1（10.60.10.11）には届かないことを確かめる
2. フィルター SSH（tcp 22）と、コントラクト MNT-SVC（Filters は SSH と icmp）を作る。EPG-WEB が Provided、EPG-MNT が Consumed。MNT1 から WEB1・WEB2 に ping と SSH が届くことを確かめる
3. WEB1 から WEB2 に ping が届くことを確かめる（同じ EPG）
4. EPG-WEB の Policy タブで Intra EPG Isolation を Enforced にする。WEB1 と WEB2 の間だけが止まり、MNT1 から WEB1・WEB2 と、WEB1 から AP1 の HTTP は今までどおりなことを確かめる

### つまずきやすい点

- EPG-MNT の VLAN は 150（EPG-WEB の 110 とはちがう番号）。同じリーフで同じ VLAN を 2 つの EPG に使うことはできない
- Intra EPG Isolation は「同じ EPG の中」を止めるもの。ほかの EPG との間（コントラクト）には関係しない
- SSH を試すときは timeout 3 bash -c "</dev/tcp/10.60.10.11/22"; echo rc=$? で、ポートまで届くかを見る

### 考えてみよう

1. MNT1 と WEB1 は同じサブネット・同じ BD なのに、EPG-MNT を作っただけでは届きませんでした。BD と EPG の役割のちがいを、一言で説明してください。
2. Intra EPG Isolation は、どんなサーバーのグループで使うと便利だと思いますか。

### 確かめる項目

確認項目・セキュリティ試験は「試験項目一覧\_ACI入門.xlsx」の「お題 70」シートにあります。

## お題 71 障害対応 ACI 入門

お題 70 の完成形（MNT-SVC と Intra EPG Isolation まで）を運用しているところに届いた申告です。テンプレート「お題 71-1 …（障害あり）」〜「お題 71-5 …（障害あり）」を開いて、1 件ずつ直します。

ACI の切り分けは、次の順に見ると迷いません。

1. フォルト（System › Faults）：設定のまちがいの多くはここに出る
2. エンドポイント（Operations › EP Tracker、リーフの show endpoint）：サーバーがどのリーフ・どの EPG で覚えられているか
3. アクセスポリシーとポート（EPG の Static Ports の Status、リーフの show vlan extended）：EPG がそのポートに作られているか
4. BD とサブネット（BD の Subnets、リーフの show ip interface brief vrf TENANT01:VRF01）：ゲートウェイがあるか
5. コントラクト（EPG の Contracts、リーフの show zoning-rule）：EPG の間を通しているか

### 71-1 WEB2 だけがゲートウェイにも届かない

> 申告（アプリの担当）：LEAF102 の WEB2（10.60.10.12）が、ゲートウェイ 10.60.10.1 にも届かない。同じ EPG の WEB1 は問題ない。作業記録：昨日、ポートの VLAN の番号を整理して、WEB2 のポートを 210 にした。

ヒント：フォルトを見る。210 は、ポートで使ってよい VLAN の範囲に入っているか。

### 71-2 DB1 がゲートウェイにも届かない

> 申告（アプリの担当）：DB1（10.60.30.11）が、ゲートウェイ 10.60.30.1 にも届かない。AP1 から DB1 の 3306 も届かない。作業記録：昨日、EPG-DB を消して作り直した（BD・スタティックポート・コントラクトは元どおりに付けた）。

ヒント：作り直したときに付け忘れたものはないか。フォルトの文と、EPG-DB の Policy タブ。

### 71-3 AP1 からどこにも届かない

> 申告（アプリの担当）：AP1（10.60.20.11）から、ゲートウェイ 10.60.20.1 にも、DB1 にも届かない。作業記録：昨日、BD-AP の設定を見直した。フォルトは出ていない。

ヒント：フォルトが出ない障害もある。LEAF101 にゲートウェイ 10.60.20.1 はあるか。

### 71-4 WEB1 から AP1 の Web が見えない

> 申告（アプリの担当）：WEB1 から curl http://10.60.20.11 がタイムアウトする。AP1 から DB1 の 3306 は届く。作業記録：昨日、AP-SVC を付け直した。フォルトは出ていない。

ヒント：逆向き（AP1 から WEB1 の Web）も試してみる。EPG-WEB と EPG-AP の Contracts タブ。

### 71-5 LEAF101 の WEB1 だけがつながらない

> 申告（アプリの担当）：WEB1（10.60.10.11）が、ゲートウェイ 10.60.10.1 に届かない。保守用の MNT1 から WEB1 に SSH もできない。同じ LEAF101 の AP1 と MNT1 は問題ない。作業記録：昨日、LEAF101 のサーバー用のポートの範囲を見直した。

ヒント：フォルトの文に出てくる言葉（インターフェースセレクタ・AAEP）。Fabric › Access Policies › Interfaces の LEAF101 の行。

### 直したあとの確認

申告ごとの確認（5 件）は「試験項目一覧\_ACI入門.xlsx」の「お題 71」シートにあります。
