# アライドテレシス x230 でフロアスイッチを入れる

アライドテレシスの CentreCOM x230 シリーズは、日本の会社のフロアスイッチ（L2 スイッチ）としてよく使われています。OS は AlliedWare Plus（AW+）で、enable・configure terminal・interface・show running-config など、コマンドの形は Cisco とほぼ同じです。ただ、ポートの名前（port1.0.1）、トランクの VLAN の決まり、LACP の書き方、アドレスと経路の書き方がちがい、Cisco のつもりで入れると止まるところがあります。このお題では、Cisco との対応をつかんでから、本社 3 階に置いた x230 を工場出荷の状態から設定して、コア（Cisco）に LACP でつなぎます。構築のお題 234、障害対応のお題 235（235-1〜235-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_アライドテレシス.xlsx」（Excel、お題ごとのシート）にまとめています。設定を決めるときは「x230 設定シート.xlsx」（書きこみ用。シートは 使い方・VLAN とポート・LACP とトランク・管理・作業の手順）を使います。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 234 アライドテレシス x230 でフロアスイッチを入れる | 工場出荷のままの x230 に、VLAN とアクセスポート・コアへの LACP とタグ VLAN・管理用のアドレスと SSH を入れて保存する | CentreCOM AT-x230-18GT（AlliedWare Plus）、vlan database、interface port1.0.1-1.0.8、channel-group・po1、switchport trunk allowed vlan add、ip route 0.0.0.0/0、service ssh、Cisco Catalyst のコア | ★★ | 1.5 時間 |
| 235 障害対応 アライドテレシス | お題 234 を終えたフロアに起きた 5 つの障害 | トランクのタグ VLAN、デフォルトルート、ポートの範囲の重なり、LACP のメンバー、access と trunk の切りかえ | ★★ | 1.5 時間 |

## AW+ の基本（Cisco とのちがい）

### モードと保存

- コンソールは `awplus>`（非特権 EXEC）から始まります。`enable` で `awplus#`（特権 EXEC）、`configure terminal` で `awplus(config)#`。インタフェースは `awplus(config-if)#`、VLAN の作成は `vlan database` のあとの `awplus(config-vlan)#` です
- 設定モードで show を使うときは、前に `do` を付けます（`do show vlan all`）
- コマンドは入れたとたんに動きます。保存は `copy running-config startup-config`（`write memory`・`write file` も同じ）。「Building configuration...」「[OK]」と出ます
- 工場出荷では、全ポートが vlan1 のアクセスポートです。ユーザーは manager（パスワード friend）が 1 つだけあります。そのまま使い続けないで、自分たちのユーザーを作ります
- シミュレーターでは、コンソールのログインを省略しています（awplus> から始まります）。SSH で入るときはパスワードを聞きます

### ポートの名前

x230-18GT のポートは port1.0.1〜port1.0.18 です（1 台目・0・ポート番号）。いくつかまとめて設定するときは `interface port1.0.1-1.0.8` のように範囲で書きます。LACP で束ねると po1、スタティックで束ねると sa1 ができます。VLAN のインタフェースは `vlan99` です。

### Cisco との対応

| したいこと | Cisco（IOS） | アライドテレシス（AW+） |
| --- | --- | --- |
| 設定を見る・保存 | show running-config・copy running-config startup-config | 同じ（write memory も同じ） |
| VLAN を作る | vlan 10 → name SALES | vlan database → vlan 10 name SALES |
| 範囲で設定 | interface range Gi1/0/1 - 8 | interface port1.0.1-1.0.8 |
| アクセスポート | switchport mode access・switchport access vlan 10 | 同じ（初期設定がアクセス） |
| トランク | switchport mode trunk（初期はすべての VLAN が通る） | switchport mode trunk → switchport trunk allowed vlan add 10,20（**add した VLAN しか通らない**） |
| ネイティブ VLAN | switchport trunk native vlan 99 | 同じ。none でタグなしを通さない |
| LACP | channel-group 1 mode active → Port-channel1 | channel-group 1 mode active → po1 |
| スタティックの束ね | channel-group 1 mode on | static-channel-group 1 → sa1 |
| 管理のアドレス | interface Vlan99 → ip address 10.1.99.31 255.255.255.0 | interface vlan99 → ip address 10.1.99.31/24（/長さで書く） |
| デフォルトゲートウェイ | ip default-gateway 10.1.99.1（L2 スイッチ） | ip route 0.0.0.0/0 10.1.99.1 |
| SSH だけにする | ip ssh・transport input ssh | service ssh・no service telnet |
| 隣の機器を見る | show cdp neighbors | LLDP を使う（このシミュレーターでは作っていない。コアの show cdp neighbors にも出ない） |

### トランクと VLAN の決まり（Cisco とちがう 3 つ）

1. **トランクにしたポートは、タグ付きではどの VLAN にも入っていません**。`switchport trunk allowed vlan add 10,20,30,99` で足します。あとから VLAN を増やしたら、トランクにも add が要ります（お題 235-1）
2. **access と trunk を切りかえると、所属 VLAN は vlan1 に戻ります**。trunk にしてから access に戻すと、`switchport access vlan 30` は消えています（お題 235-5）
3. **allowed vlan add にネイティブ VLAN を書くと、ネイティブ VLAN は none になります**。タグなしで来る通信が通らなくなります（変更課題）

### LACP

- 束ねるポートは、`channel-group` を入れる時点で同じ VLAN の設定でなくてはなりません。工場出荷のままのポートどうしならそのまま束ねられます
- 束ねたあとの VLAN の設定は po1 に入れます（メンバーのポートにも同じ設定が入ります）
- あとから 1 本足すときは、そのポートを先に po1 と同じ VLAN の設定にしてから `channel-group` を入れます（お題 235-4）
- 状態は `show etherchannel`（メンバーの一覧）と `show etherchannel summary`（synchronized＝束ねて使っている、disabled＝使っていない）で見ます

> このラボの値：アドレス・ユーザー名・パスワードはラボ用の値です。x230 の表示は、アライドテレシスのコマンドリファレンスの使用例（show running-config・show vlan・show interface brief・show interface switchport・show etherchannel・show ip interface・show ip route・ping・copy の表示）に合わせてあります。確かめられなかったところ（エラーの文言の一部・再起動の確認・show system など）は（シミュレータ）の注記にしています。スパニングツリーは初期設定の RSTP のまま、LLDP・ループ検出（loop-protection）・PoE は作っていません。

## お題 234 アライドテレシス x230 でフロアスイッチを入れる

みなと商事は、本社 3 階を事務所にします。3 階には、箱から出したばかりのアライドテレシス CentreCOM AT-x230-18GT（工場出荷の設定）を置き、コアの HQ-CORE（Cisco）とは 2 本のケーブル（port1.0.17・1.0.18）でつなぎました。PC も席のポートにつないであります。コアはもう設定してあり（VLAN・SVI・DHCP・Po1 の LACP）、3 階がつながるのを待っています。テンプレートは「お題 234 アライドテレシス x230 でフロアスイッチを入れる（VLAN・LACP・管理）」です。

### 機器と配線

| 機器 | 役割 | アドレス |
| --- | --- | --- |
| F3-SW | 3 階のフロアスイッチ（アライドテレシス AT-x230-18GT）。port1.0.17・1.0.18 がコアへ | vlan99 10.1.99.31/24 |
| HQ-CORE | 本社のコアスイッチ（Cisco）。Gi1/0/1・1/0/2 が F3-SW（Po1・LACP）。各 VLAN のゲートウェイと DHCP | 10.1.10.1・10.1.20.1・10.1.30.1・10.1.99.1・10.1.100.1 |
| F3-PC1 | 営業部の席（port1.0.1） | DHCP（10.1.10.x） |
| F3-PC2 | 開発部の席（port1.0.9） | DHCP（10.1.20.x） |
| F3-PC3 | 来客用の席（port1.0.13） | DHCP（10.1.30.x） |
| HQ-ADM | 情報システム部の管理 PC（コアの Gi1/0/3） | 10.1.100.50 |
| HQ-SRV | 本社の社内サイト（Web サーバー） | 10.1.100.10 |

VLAN：10 SALES（営業）・20 DEV（開発）・30 GUEST（来客）・99 MGMT（管理）・100 SERVER（本社のサーバー。コアだけ）。コアの Po1 は、タグ付きで 10・20・30・99 を通すトランク（ネイティブ VLAN は 1 のまま）。パスワード（ラボ用の値）：HQ-CORE の enable secret は Minato#En4ble、F3-SW に作るユーザー netadmin のパスワードは Minato#Adm1n。

### 要件

- ホスト名は F3-SW、時刻は日本（clock timezone JST plus 9:00）。ユーザー netadmin（privilege 15）を作り、初期のユーザー manager は消す
- VLAN 10・20・30・99 を作る（名前は SALES・DEV・GUEST・MGMT）
- port1.0.1〜1.0.8 は VLAN 10、port1.0.9〜1.0.12 は VLAN 20、port1.0.13〜1.0.16 は VLAN 30 のアクセスポート
- port1.0.17・1.0.18 を LACP（active）で束ねて po1 にし、タグ付きで VLAN 10・20・30・99 を通す
- 管理は vlan99 に 10.1.99.31/24。デフォルトルートは 10.1.99.1。本社の HQ-ADM から SSH で入れるようにして、telnet は止める
- 最後に保存する

### 進める順番

1. **いまを見る**：F3-SW のコンソールで Enter → `enable` → `show running-config`・`show vlan all`（工場出荷）。特権モードのまま `interface port1.0.1` と入れると `% Invalid input detected at '^' marker.`
2. **全体と VLAN**：`configure terminal` → hostname・clock timezone・username netadmin・no username manager → `vlan database`（vlan 10 name SALES など）→ `exit`
3. **アクセスポート**：`interface port1.0.1-1.0.8` → `switchport access vlan 10`、同じように 20・30。`do show vlan all`
4. **LACP**：`interface port1.0.17-1.0.18` → `channel-group 1 mode active` → `interface po1` → `switchport mode trunk` → `switchport trunk allowed vlan add 10,20,30,99`。`do show etherchannel summary`、HQ-CORE で `show etherchannel summary`。PC で `ipconfig /renew`・`ping 10.1.100.10`
5. **管理**：`interface vlan99` → `ip address 10.1.99.31/24` → `ip route 0.0.0.0/0 10.1.99.1` → `crypto key generate hostkey rsa` → `service ssh` → `no service telnet`。HQ-ADM から `ping 10.1.99.31`・`ssh -l netadmin 10.1.99.31`・`telnet 10.1.99.31`
6. **保存**：`copy running-config startup-config` → `show startup-config`

### つまずきやすい点

- 設定は `configure terminal` のあと。show は設定モードでは `do show …`
- `switchport mode trunk` だけでは、タグ付きの VLAN はどれも通らない（allowed vlan add を忘れない）
- アドレスは `/24` の形。`ip address 10.1.99.31 255.255.255.0` は受けつけない
- デフォルトゲートウェイは `ip route 0.0.0.0/0 …`。経路がないと、同じ VLAN（コア）からは届いても、別のネットワークの管理 PC からは届かない
- LACP で束ねたあとは、VLAN の設定を po1 に入れる。あとから足すポートは、先に同じ VLAN の設定にする

### 考えてみよう

答えは「解答例」タブのお題 234 の最後にあります。

1. Cisco のコアの Po1 は `switchport trunk allowed vlan 10,20,30,99` です。F3-SW の po1 で `allowed vlan add` を書かないで `switchport mode trunk` だけにすると、3 階の PC はどうなりますか。
2. `show vlan all` で VLAN 1 に `po1(u)` が出ています。これは何を表していますか。
3. port1.0.17 だけを `channel-group 1 mode active` にして、port1.0.18 を入れ忘れたとします。ふだんは気づきにくいのはなぜですか。何を見れば気づけますか。
4. HQ-ADM から F3-SW に ping するとき、F3-SW の返事はどこを通って HQ-ADM に戻りますか。デフォルトルートがないと、どこで止まりますか。

### 変更課題

3 階の会議室に無線 AP を置くことになりました。AP の管理は VLAN 99 をタグなしで、社員用の VLAN 10 と来客用の VLAN 30 はタグ付きで使います。AP は port1.0.16 につなぎます（テンプレートには、AP の代わりに管理用のアドレス 10.1.99.40 を持つ PC「F3-AP」を足して試します）。

- port1.0.16 をトランクにして、ネイティブ VLAN を 99、タグ付きで 10・30 を通す
- `show interface port1.0.16 switchport` と `show vlan all` で確かめる。F3-AP から 10.1.99.1 に届く
- わざと `switchport trunk allowed vlan add 10,30,99` と入れて、ネイティブ VLAN がどうなるかを見る（AP のタグなしの通信が通らなくなる）。見たら元に戻して保存する

### 確かめる項目

確かめる項目は「試験項目一覧\_アライドテレシス.xlsx」の「お題 234」シートにあります。

## お題 235 障害対応 アライドテレシス

お題 234 を終えた 3 階に起きた障害です。テンプレートは「お題 235-N …（障害あり）」です。申告だけを手がかりに、原因を見つけて直し、直したあとに保存してください。障害対応の進め方と報告書のひな形は はじめに タブにあります。

x230 では、`show vlan all`（VLAN ごとのポート）・`show interface switchport`（ポートごとの VLAN）・`show interface brief`・`show etherchannel`・`show ip route`・`show running-config` が大きな手がかりになります。コア側は HQ-CORE の `show etherchannel summary`・`show interfaces trunk` です。

### 235-1 来客用の席の PC だけ、ネットワークにつながらない

> 申告（3 階）：来客用の席（port1.0.13 の F3-PC3）の PC が、アドレスをもらえない。営業と開発の席は使える。前任者のメモ：「来客用の VLAN 30 を足した。コアの HQ-CORE と F3-SW の vlan database、port1.0.13〜1.0.16 の設定は済ませた」。

ヒント：show vlan all で、VLAN 30 にはどのポートが入っているか。コアへの po1 は入っているか。

### 235-2 本社の管理 PC から F3-SW に入れない

> 申告（情報システム部）：本社の HQ-ADM（10.1.100.50）から F3-SW（10.1.99.31）に SSH で入れない。ping も返らない。3 階の PC は普通に使えている。前任者のメモ：「コアスイッチの入れ替えのとき、管理 VLAN のゲートウェイを 10.1.99.254 から 10.1.99.1 に変えた。ほかのフロアのスイッチは直した」。

ヒント：同じ VLAN 99 のコア（HQ-CORE）から ping すると届くか。F3-SW の show ip route。

### 235-3 開発部の PC のアドレスが営業部のものになっている

> 申告（3 階の開発部）：席替えのあと、F3-PC2（port1.0.9）の IP アドレスが 10.1.10.x（営業部のネットワーク）になっている。開発部は 10.1.20.x のはず。前任者のメモ：「席替えに合わせて、営業部のポートを port1.0.1〜1.0.10 に広げた」。

ヒント：show vlan all で、port1.0.9 はどの VLAN にいるか。interface の範囲が重なったときは、あとから入れた設定が残る。

### 235-4 コアの工事で 1 本止めたら、3 階が全部止まった

> 申告（施設の担当）：けさ、コアの HQ-CORE の工事で、F3-SW につながる Gi1/0/1 を一時的に shutdown した。2 本で冗長にしてあると聞いていたのに、3 階の PC がすべて止まった。

ヒント：show etherchannel の Member に、2 本とも入っているか。HQ-CORE の show etherchannel summary で Gi1/0/2 の印（P か I か）。

### 235-5 来客用の席の PC が、試験のあとからつながらない

> 申告（3 階）：来客用の席（port1.0.13 の F3-PC3）の PC がアドレスをもらえない。前任者のメモ：「きのう、port1.0.13 に無線 AP（タグ VLAN を使う）を試しにつないだので trunk にした。試験が終わったので switchport mode access に戻した。保存もした」。

ヒント：show interface port1.0.13 switchport の Default Vlan。access と trunk を切りかえると、AW+ では所属 VLAN がどうなるか。

### 直したあとの確認

申告ごとの確認（5 件）は「試験項目一覧\_アライドテレシス.xlsx」の「お題 235」シートにあります。
