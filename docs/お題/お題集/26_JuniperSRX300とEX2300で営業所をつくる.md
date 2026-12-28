# Juniper SRX300 と EX2300 で営業所をつくる

Juniper Networks の機器は Junos OS で動きます。ファイアウォールの SRX シリーズも、スイッチの EX シリーズも、同じ Junos の CLI です。Cisco とは考え方が大きくちがい、入れた設定は「候補（candidate）」にたまるだけで、`commit` するまで動きません。設定は階層（木）になっていて、`set` で足し、`delete` で消し、`show | compare` でコミット済みの設定とのちがいを見ます。このお題では、Junos の操作の決まりをつかんでから、福岡営業所の SRX300 と EX2300 を設定して、ゾーン・ポリシー・NAT・VLAN でつなぎます。構築のお題 252、障害対応のお題 253（253-1〜253-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_Juniper.xlsx」（Excel、お題ごとのシート）にまとめています。設定を決めるときは「SRX・EX 設定シート.xlsx」（書きこみ用。シートは 使い方・VLAN とポート・ゾーンとポリシー・NAT と DHCP・作業の手順）を使います。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 252 Juniper SRX300 と EX2300 で営業所をつくる | キッティングだけの SRX と EX に、VLAN とポート・VLAN ごとのインタフェース・ゾーンとポリシー・送信元 NAT・DHCP サーバー・管理ユーザーを入れて commit する | Juniper SRX300・EX2300（Junos OS）、configure・set・edit・show \| compare・commit・rollback、security zones・policies・nat source、vlans・interface-range・irb | ★★★ | 2 時間 |
| 253 障害対応 Juniper | お題 252 を終えた営業所に起きた 5 つの障害 | host-inbound-traffic、NAT の rule-set、ポリシーの順番（insert）、commit していない変更、irb と VLAN のつながり | ★★★ | 2 時間 |

## Junos の基本（Cisco とのちがい）

### モード

- コンソールに root で入ると、まず FreeBSD のシェル（`root@FUK-SRX%`、EX は `root@FUK-SW:RE:0%`）です。`cli` と入れて Junos の CLI に入ります。root 以外のユーザー（SSH で入る netadmin など）は、はじめから CLI です
- `>` は運用モード（Cisco の特権 EXEC に近い。show・ping）。`configure` で設定モード（`#`）に入ります。設定モードでは、プロンプトの上に `[edit]`（いまいる階層）が出ます
- EX2300 では、プロンプトの上に `{master:0}` も出ます（バーチャルシャーシの番号。1 台でも出ます）
- 設定モードで運用モードのコマンドを使うときは、前に `run` を付けます（`run show vlans`）。Cisco の `do` にあたります
- コマンドは、ほかと区別できるところまで省略できます（`sh int ter` は show interfaces terse、`conf` は configure）

### 候補とコミット

- `set` で入れた設定は、候補（candidate）にたまるだけで、まだ動きません。`commit` すると、候補がまとめて動き出します（コミット済みの設定＝active）
- `commit check` は、動かさずに確かめるだけ。まちがいがあると `error: configuration check-out failed` と出て、何も変わりません
- `show | compare` で、候補とコミット済みの設定のちがい（+ 足した行・- 消した行）を見ます。commit の前にかならず見ます
- `rollback` は、候補をコミット済みの設定に戻します（変更をやめる）。`rollback 1` は 1 つ前のコミットの設定を候補に読みこみます（そのあと commit すると元に戻る）。`show system commit` でコミットの記録を見ます
- 候補はみんなで共有です。commit しないで設定モードを出ると、変更は候補に残ったままになり、次に `configure` した人に「The configuration has been changed but not committed」と出ます
- Junos には「保存（write memory）」がありません。commit した設定は、再起動しても残ります。commit していない候補は、再起動で消えます
- 最初の commit の前に、root のパスワード（`set system root-authentication plain-text-password`）が要ります（このお題では、キッティングで入れてあります）

### 階層の動き方

- `edit security zones security-zone trust` で、その階層に入ります（プロンプトの上が `[edit security zones security-zone trust]` になる）。そこでは `set interfaces ge-0/0/1.10` のように、短く書けます
- `top` で一番上（`[edit]`）に、`up` で 1 つ上に戻ります。`exit` は 1 つ前の階層に戻り、一番上では設定モードを出ます
- `show` は、いまいる階層から下の候補を表示します。`show | display set` で、set の形で表示します（そのまま貼り付けられる）

### Cisco との対応

| したいこと | Cisco（IOS） | Juniper（Junos） |
| --- | --- | --- |
| 設定に入る | configure terminal | configure（候補を編集） |
| 動かす・保存 | すぐ動く・copy running-config startup-config | commit（動かす。保存も兼ねる） |
| 設定を見る | show running-config | show configuration（運用モード）・show（設定モード、候補） |
| 変更を見る | — | show \| compare |
| 元に戻す | 手で no を入れる | rollback（候補を戻す）・rollback 1 → commit（前の設定に戻す） |
| 設定モードで show | do show … | run show … |
| VLAN | vlan 10 → name SALES | set vlans SALES vlan-id 10 |
| アクセスポート | switchport access vlan 10 | set interfaces ge-0/0/0 unit 0 family ethernet-switching interface-mode access vlan members SALES |
| トランク | switchport mode trunk・allowed vlan 10,20 | interface-mode trunk vlan members \[ SALES GUEST \] |
| 範囲で設定 | interface range Gi1/0/1 - 8 | set interfaces interface-range 名前 member-range ge-0/0/0 to ge-0/0/7 → その名前に設定 |
| SVI | interface Vlan99 → ip address | set interfaces irb unit 99 family inet address … → set vlans MGMT l3-interface irb.99 |
| サブインタフェース | interface Gi0/1.10 → encapsulation dot1Q 10 | set interfaces ge-0/0/1 vlan-tagging → unit 10 vlan-id 10 |
| 経路 | ip route 0.0.0.0 0.0.0.0 GW | set routing-options static route 0.0.0.0/0 next-hop GW |
| アドレスの書き方 | 10.40.10.1 255.255.255.0 | 10.40.10.1/24 |

### SRX：ゾーンとポリシー

- SRX は、インタフェース（unit）をセキュリティゾーンに入れます。どのゾーンにも入っていないインタフェースは、通信をすべて捨てます
- ゾーンからゾーンへの通信は、`security policies from-zone A to-zone B` のポリシーで許可します。ポリシーは上から順に見て、最初に一致したもので決まります。どれにも一致しなければ、既定の deny-all で捨てます
- 同じゾーンの中（trust → trust）の通信にも、ポリシーが要ります（このお題では、営業部の PC から EX の管理（VLAN 99）に入るため）
- 新しいポリシーは、その from-zone・to-zone の一番下に足されます。上に入れるときは `insert … before policy …` を使います（お題 253-3）
- ポリシーはセッション（行きと戻りの組）を作るので、戻りの通信のポリシーは要りません（`show security flow session`）
- SRX 自身あての通信（ping・SSH・DHCP の要求）は、ポリシーではなく、ゾーン（またはインタフェース）の `host-inbound-traffic system-services` で許可します。DHCP サーバーにするなら `dhcp` も要ります（お題 253-1）

### SRX：送信元 NAT と DHCP サーバー

- 送信元 NAT は `security nat source rule-set` で、どのゾーンから（from）どのゾーンへ（to）を決め、rule の `then source-nat interface` で出ていくインタフェースのアドレスに変えます（Cisco の ip nat inside source … overload にあたる）
- from のゾーンに入っていない通信は NAT されず、プライベートアドレスのままインターネットに出て、戻ってきません（お題 253-2）
- DHCP サーバーは、`system services dhcp-local-server group` に配るインタフェースを書き、`access address-assignment pool` に範囲・ゲートウェイ（router）・DNS（name-server）を書きます

### EX：VLAN と irb

- VLAN は名前で作り（`set vlans SALES vlan-id 10`）、ポートには名前で入れます（`vlan members SALES`）
- irb（Cisco の SVI）は、`interfaces irb unit 99` にアドレスを書くだけでは VLAN につながりません。`vlans MGMT l3-interface irb.99` で VLAN と結びつけます（お題 253-5）
- interface-range は、名前を付けた「ポートの束」です。メンバー（member・member-range）を変えると、そのポートの設定も変わります

> このラボの値：アドレス・ユーザー名・パスワードはラボ用の値です。Junos の表示は、Juniper のドキュメントの例（show interfaces terse・show route・show security flow session・show security policies・show security zones・show dhcp server binding・show system commit・show | compare・commit・rollback の表示）に合わせてあります。確かめられなかったところ（commit のエラーの一部・show version・show security nat など）は（シミュレータ）の注記にしています。スクリーン・IDP・UTM・LLDP・スパニングツリーは作っていません。

## お題 252 Juniper SRX300 と EX2300 で営業所をつくる

みなと商事は、福岡営業所を開きます。インターネットの出口に Juniper SRX300（FUK-SRX）、フロアに EX2300（FUK-SW）を置き、配線も済ませました。2 台とも、キッティングでホスト名と root のパスワードだけ入れてあります（ほかの設定は空）。プロバイダーとは固定のアドレスで、ISP の機器・DNS サーバー・インターネットの Web サイトは用意してあります。テンプレートは「お題 252 Juniper SRX300 と EX2300 で営業所をつくる（ゾーン・ポリシー・NAT・VLAN）」です。

### 機器と配線

| 機器 | 役割 | アドレス |
| --- | --- | --- |
| FUK-SRX | 営業所のファイアウォール（Juniper SRX300）。ge-0/0/0 が ISP、ge-0/0/1 が FUK-SW（VLAN ごとの unit） | ge-0/0/0.0 203.0.113.42/30、ge-0/0/1.10 10.40.10.1/24、.20 10.40.20.1/24、.99 10.40.99.1/24 |
| FUK-SW | フロアのスイッチ（Juniper EX2300）。ge-0/0/11 が FUK-SRX へのトランク | irb.99 10.40.99.2/24 |
| FUK-PC1・FUK-PC2 | 営業部の PC（ge-0/0/0・ge-0/0/1）。FUK-PC1 は管理にも使う | DHCP（10.40.10.x） |
| FUK-GUEST | 来客用の席の PC（ge-0/0/8） | DHCP（10.40.20.x） |
| ISP | プロバイダーのルーター | 203.0.113.41 |
| ISP-DNS | プロバイダーの DNS サーバー | 198.51.100.53 |
| INET-WEB・INET-SHARE | インターネットの Web サイト（www.example.jp）とファイル共有サイト（share.example.net） | 198.51.100.130・198.51.100.70 |

VLAN とゾーン：VLAN 10 SALES（営業、ゾーン trust）・20 GUEST（来客、ゾーン guest）・99 MGMT（管理、ゾーン trust）。インターネット側はゾーン untrust。パスワード（ラボ用の値）：root は Minato#Root1、作るユーザー netadmin は Minato#Adm1n。

### 要件

- 2 台とも：時刻は日本（time-zone Asia/Tokyo）。ユーザー netadmin（class super-user）を作り、SSH で入れるようにする
- EX：VLAN SALES（10）・GUEST（20）・MGMT（99）を作る。ge-0/0/0〜7 は SALES、ge-0/0/8〜9 は GUEST のアクセスポート（interface-range で）。ge-0/0/11 は 3 つの VLAN を通すトランク。管理は irb.99 に 10.40.99.2/24（MGMT と結びつける）、既定の経路は 10.40.99.1
- SRX：ge-0/0/0 に 203.0.113.42/30、既定の経路は 203.0.113.41。ge-0/0/1 は vlan-tagging にして、unit 10・20・99（vlan-id も同じ番号）に .1/24
- SRX：ゾーン trust（ge-0/0/1.10・ge-0/0/1.99。SRX あてに ping・ssh・dhcp を許可）、guest（ge-0/0/1.20。dhcp だけ許可）、untrust（ge-0/0/0.0）
- SRX：ポリシー allow-out（trust → untrust）・trust-intra（trust → trust）・guest-out（guest → untrust）は、すべて許可。来客から営業部へは通さない（ポリシーを作らない）
- SRX：送信元 NAT（rule-set to-internet：from zone trust と guest、to zone untrust、source-nat interface）
- SRX：DHCP サーバー（SALES は 10.40.10.100〜199、GUEST は 10.40.20.100〜199。ゲートウェイは各 VLAN の .1、DNS は 198.51.100.53）

### 進める順番

1. **いまを見る**：FUK-SRX のコンソールで Enter → `cli` → `show configuration`（キッティングだけ）・`show route`（経路なし）
2. **EX**：FUK-SW で `cli` → `configure` → system・vlans・interface-range・ge-0/0/11・irb・routing-options を set → `show | compare` → `commit check` → `commit` → `run show vlans`
3. **SRX のインタフェースと経路**：FUK-SRX で `configure` → system・interfaces（ge-0/0/0・ge-0/0/1 の vlan-tagging と unit）・routing-options を set
4. **SRX のゾーンとポリシー**：`edit security zones security-zone trust` → `set host-inbound-traffic system-services ping` など → `top`。ポリシーも `edit security policies from-zone trust to-zone untrust policy allow-out` → `set match …` → `set then permit` → `top`
5. **SRX の NAT と DHCP**：`edit security nat source rule-set to-internet` → from・to・rule。`system services dhcp-local-server` と `access address-assignment pool`
6. **commit**：`show | compare` で全体を見てから `commit` → `run show security zones`・`run show route`
7. **確かめる**：PC で `ipconfig /renew`・`curl http://198.51.100.130/`・`nslookup www.example.jp`。FUK-GUEST から営業部の PC に届かないこと。SRX で `show security flow session`・`show dhcp server binding`。FUK-PC1 から `ssh -l netadmin 10.40.10.1` と `ssh -l netadmin 10.40.99.2`

### つまずきやすい点

- `set` しただけでは動かない。`commit` を忘れない（commit しないで出ると「Exit with uncommitted changes?」と聞かれる）
- 設定モードのプロンプトは `#`。show の運用モードのコマンドは `run show …`
- インタフェースは unit（論理インタフェース）まで書く。ゾーンに入れるのは `ge-0/0/1.10` のように unit の名前
- vlan-tagging を付けないと、unit 0 以外は commit できない
- 同じゾーンの中の通信にもポリシーが要る（trust → trust がないと、FUK-PC1 から EX の 10.40.99.2 に届かない）
- SRX が DHCP サーバーになるには、そのゾーンの host-inbound-traffic に dhcp が要る
- EX の irb は、vlans の l3-interface で VLAN と結びつけないと動かない

### 考えてみよう

答えは「解答例」タブのお題 252 の最後にあります。

1. Cisco のルーターでは、入れたコマンドがすぐ動きます。Junos の「候補 → commit」のよいところは何ですか。困るのはどんなときですか。
2. FUK-GUEST から営業部の FUK-PC1（10.40.10.x）に ping すると届きません。どの設定（または、ない設定）で止まっていますか。
3. `show security flow session` の In の行と Out の行で、アドレスがちがうところがあります。何が起きていますか。
4. ポリシー trust-intra を消すと、困ることは何ですか。インターネットは見えますか。

### 変更課題

来客用のネットワークは、Web（http・https）と DNS だけ使えるようにすることになりました（ping やほかの通信は通さない）。

- ポリシー guest-out の application を any から junos-http・junos-https・junos-dns-udp に変える（set で足してから、any を delete する。`show | compare` で見る）
- commit して、FUK-GUEST から Web と nslookup が通り、ping 198.51.100.130 が通らないことを確かめる
- `show security policies from-zone guest to-zone untrust` で Applications を確かめる

### 確かめる項目

確かめる項目は「試験項目一覧\_Juniper.xlsx」の「お題 252」シートにあります。

## お題 253 障害対応 Juniper

お題 252 を終えた福岡営業所に起きた障害です。テンプレートは「お題 253-N …（障害あり）」です。申告だけを手がかりに、原因を見つけて直し、直したあとに commit してください。障害対応の進め方と報告書のひな形は はじめに タブにあります。

SRX では `show security flow session`（セッション。どのポリシーで通ったか、NAT されたか）・`show security policies`・`show dhcp server binding`・`show configuration security …` が、EX では `show vlans`・`show interfaces terse`・`show configuration …` が大きな手がかりになります。設定モードに入ったら、まず `show | compare` で、commit していない変更がないかも見ます。

### 253-1 来客用の PC が、アドレスをもらえない

> 申告（福岡営業所）：来客用の席（FUK-SW の ge-0/0/8）の FUK-GUEST が、アドレスをもらえない。営業部の PC は使える。前任者のメモ：「セキュリティの点検で『来客用のゾーンは、SRX に入れる通信を最低限にする』ことになったので、guest ゾーンの host-inbound-traffic を ping だけにした」。

ヒント：SRX の show dhcp server binding に、10.40.20.x はあるか。DHCP の要求は SRX 自身あての通信。

### 253-2 来客用の PC が、インターネットに出られない（アドレスはもらえる）

> 申告（福岡営業所）：来客用の FUK-GUEST は 10.40.20.x のアドレスをもらえるのに、インターネットのサイト（www.example.jp）が開けない。営業部の PC は開ける。前任者のメモ：「NAT の rule-set を作り直した」。

ヒント：show security flow session で、来客のセッションの Out の行のあて先は何か（203.0.113.42 になっているか）。

### 253-3 禁止したはずのファイル共有サイトが、営業部から開ける

> 申告（情報システム部）：社外のファイル共有サイト（share.example.net、198.51.100.70）を営業部から使えないように、FUK-SRX にポリシー deny-share を足してもらった。commit もした。なのに FUK-PC1 から開ける。

ヒント：show security policies from-zone trust to-zone untrust の Sequence number。共有サイトへのセッションは、どのポリシーで通っているか。

### 253-4 来客用にしたはずの席で、営業部のアドレスが出る

> 申告（福岡営業所）：来客が増えたので、FUK-SW の ge-0/0/7 を来客用（GUEST）に変えてもらった。でも、ge-0/0/7 につないだ FUK-GUEST2 が 10.40.10.x（営業部のアドレス）をもらう。前任者のメモ：「ge-0/0/7 を SALES-PORTS から外して GUEST にした。設定は show で確かめた」。

ヒント：show vlans で、ge-0/0/7 はどの VLAN にいるか。configure したときに出るメッセージ。設定モードの show は、どの設定を見せているか。

### 253-5 スイッチの管理（SSH）に入れない

> 申告（情報システム部）：FUK-PC1 から FUK-SW（10.40.99.2）に SSH で入れない。ping も返らない。FUK-SRX（10.40.10.1）には入れる。PC はみんなふつうに使えている。前任者のメモ：「管理 VLAN の設定を見直して、vlans を整理した」。

ヒント：FUK-SW のコンソールで show interfaces terse irb。irb.99 の Link。show configuration vlans。

### 直したあとの確認

申告ごとの確認（5 件）は「試験項目一覧\_Juniper.xlsx」の「お題 253」シートにあります。
