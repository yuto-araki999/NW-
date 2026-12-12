<!--SEC 179-->
## お題 179 無線 LAN の基本（AP の登録と WPA2-PSK）

本社 1F に無線 LAN を入れます。AP はスイッチにつないだだけでは何もしません。アドレスを取り、WLC を見つけて登録し、WLC からもらった設定で SSID を出します。WLC では「SSID（WLAN）」「端末を入れる VLAN（ポリシープロファイル）」「その組（ポリシータグ）」「どの AP に付けるか（AP のタグ）」の 4 つを作ります。

### 機器と配線

機器：CORE（Catalyst 9400、各 VLAN の SVI と DHCP）、WLC1（Catalyst 9800-40、Vlan10 の 10.179.10.5 と既定ルートだけ設定済み）、ACC-1F（Catalyst 9200、AP 用の VLAN 11 とトランクだけ）、AP1・AP2（Catalyst 9120AXI-Q、つないだだけ）、SRV1（10.179.100.10）、ノート PC の NOTE1・NOTE2（Wi-Fi、DHCP）。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | CORE | GigabitEthernet1/0/1 | WLC1 | TenGigabitEthernet0/0/0（トランク：VLAN 10・20） |
| 2 | CORE | GigabitEthernet1/0/2 | ACC-1F | GigabitEthernet1/1/1（トランク：VLAN 11） |
| 3 | CORE | GigabitEthernet1/0/3 | SRV1 | Ethernet0（VLAN 100） |
| 4 | ACC-1F | GigabitEthernet1/0/1・1/0/2 | AP1・AP2 | GigabitEthernet0 |

### 要件

1. ACC-1F の AP のポート（Gi1/0/1・1/0/2）を VLAN 11 の access にし、portfast を付ける
2. CORE の AP 用の DHCP（AP-POOL）に option 43 で WLC1 のアドレスを入れる
3. WLC1 の管理インターフェースを Vlan10 にして、AP 2 台を登録する。AP の名前を AP-1F-01・AP-1F-02 にする
4. WLAN STAFF（ID 1・SSID MINATO-STAFF・WPA2-PSK）、ポリシープロファイル PP-STAFF（VLAN 20）、ポリシータグ PT-HQ を作り、AP 2 台に PT-HQ を付ける
5. NOTE1・NOTE2 を MINATO-STAFF につなぎ、10.179.20.x を取って SRV1 に届く

### パラメータシート

| 項目 | 値 |
| --- | --- |
| VLAN（CORE の SVI＝.1） | 10 WLC-MGMT 10.179.10.0/24、11 AP 10.179.11.0/24、20 STAFF 10.179.20.0/24、100 SERVER 10.179.100.0/24 |
| WLC1 | 管理 Vlan10 10.179.10.5/24、既定ルート 10.179.10.1、国コード JP |
| DHCP（CORE） | AP-POOL 10.179.11.0/24（.1〜.10 は除く）＋ option 43 hex f104.0ab3.0a05、STAFF-POOL 10.179.20.0/24（.1〜.10 は除く） |
| AP | AP1：MAC 00a2.ee7b.48c5（最初の名前 AP00A2.EE7B.48C5）→ AP-1F-01、AP2：00a2.ee41.3204 → AP-1F-02 |
| WLAN | プロファイル STAFF、ID 1、SSID MINATO-STAFF、WPA2・AES、AKM は PSK だけ、キー Minato#Staff179 |
| ポリシープロファイル | PP-STAFF：VLAN 20、中央スイッチング（既定） |
| ポリシータグ | PT-HQ：STAFF → PP-STAFF。AP-1F-01・02 に付ける |

### 進める順番

1. ACC-1F：interface range Gi1/0/1 - 2 → switchport mode access・switchport access vlan 11・spanning-tree portfast
2. CORE：ip dhcp pool AP-POOL → option 43 hex f104.0ab3.0a05。10 秒ほどで AP がアドレスを取る（show ip dhcp binding、AP の画面）
3. WLC1：wireless management interface Vlan10 → show ap summary。ap name AP00A2.EE7B.48C5 name AP-1F-01（特権モード）
4. WLC1：wlan STAFF 1 MINATO-STAFF（no security wpa akm dot1x・security wpa akm psk・security wpa psk set-key ascii 0 Minato#Staff179・no shutdown）→ wireless profile policy PP-STAFF（vlan 20・no shutdown）→ wireless tag policy PT-HQ（wlan STAFF policy PP-STAFF）→ ap 00a2.ee7b.48c5（policy-tag PT-HQ）。画面なら WLC1 の「ワイヤレス」欄
5. NOTE1・NOTE2：Wi-Fi の欄で MINATO-STAFF を選んでキーを入れる → ipconfig・ping 10.179.100.10

### つまずきやすい点

- option 43 は「f1・長さ（04）・アドレスの 16 進」。10.179.10.5 は 0a b3 0a 05。f104 を忘れる、10 進のまま書く、が多い
- AP は WLC の管理インターフェースのアドレスに登録する。wireless management interface がないと、WLC を見つけても登録できない
- WLAN とポリシープロファイルは作ると shutdown。no shutdown を忘れると SSID が出ない
- WLAN を作るとはじめは 802.1X（AKM dot1x）。PSK にするには no security wpa akm dot1x と security wpa akm psk の両方
- タグを付けない AP は default-policy-tag で、WLAN ID 1〜16 を default-policy-profile（VLAN 1）で出す。SSID は見えてつながるのに、アドレスが取れない
- ap のあとの MAC は Ethernet の MAC（show ap summary の Ethernet MAC）。Radio MAC ではない

### 確認項目

- [ ] WLC1 の show ap summary に AP-1F-01・AP-1F-02（Registered、C9120AXI-Q、CC JP）
- [ ] show wlan summary に MINATO-STAFF（UP、[WPA2][PSK][AES]）。show ap tag summary で 2 台とも PT-HQ（Static）
- [ ] NOTE1・NOTE2 の ipconfig が 10.179.20.x、SRV1 へ ping が届く。netsh wlan show interfaces が connected
- [ ] show wireless client summary に 2 台（Run）

<!--SEC 180-->
## お題 180 社員とゲストの SSID（VLAN 分けと ACL）

来客用の Wi-Fi を作ります。ゲストは社員と別の VLAN（30）に入れ、インターネット（ここでは EXT-SRV）には出られるが社内のサーバーには入れないようにします。SSID を分けるだけでは足りず、VLAN・DHCP・ACL まで含めて「分ける」のが大事です。

### 機器と配線

お題 179 の完成形（AP-1F-01・02、MINATO-STAFF、NOTE1 がつながっている）に、EDGE（インターネットの出口）と EXT-SRV（198.51.100.10、インターネットのサーバーの代わり）、ゲストのノート PC GUEST1 を足しました。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | CORE | GigabitEthernet1/0/8（10.180.255.1/30） | EDGE | GigabitEthernet0/0（10.180.255.2/30） |
| 2 | EDGE | GigabitEthernet0/1（198.51.100.1/24） | EXT-SRV | Ethernet0 |
| 3 | ほかはお題 179 と同じ | | | |

### 要件

1. CORE に VLAN 30（GUEST）の SVI 10.180.30.1/24 と DHCP（GUEST-POOL）を作る
2. ゲストの VLAN に ACL GUEST-IN（入り）：DHCP は通す、10.0.0.0/8（社内）へは行かせない、それ以外（インターネット）は通す
3. CORE と WLC1 のあいだのトランクに VLAN 30 を通し、WLC1 にも vlan 30 を作る
4. WLAN GUEST（ID 2・SSID MINATO-GUEST・オープン）とポリシープロファイル PP-GUEST（VLAN 30）を作り、PT-HQ に足す
5. GUEST1 は EXT-SRV に届き、SRV1 には届かない。NOTE1（社員）はどちらにも届く

### パラメータシート

| 項目 | 値 |
| --- | --- |
| VLAN 30 | GUEST、CORE の Vlan30 10.180.30.1/24 |
| DHCP | GUEST-POOL 10.180.30.0/24、ゲートウェイ 10.180.30.1、.1〜.10 は除く |
| ACL GUEST-IN | permit udp any any eq bootps → deny ip any 10.0.0.0 0.255.255.255 → permit ip any any。Vlan30 の in |
| トランク | CORE Gi1/0/1・WLC1 Te0/0/0：allowed vlan add 30 |
| WLAN | プロファイル GUEST、ID 2、SSID MINATO-GUEST、オープン（WPA なし） |
| ポリシープロファイル | PP-GUEST：VLAN 30 |
| ポリシータグ | PT-HQ に GUEST → PP-GUEST を足す（STAFF → PP-STAFF はそのまま） |
| 経路 | CORE の既定ルート → EDGE（10.180.255.2）、EDGE → 10.180.0.0/16 は CORE（設定済み） |

### 進める順番

1. CORE：vlan 30・ip access-list extended GUEST-IN・interface Vlan30（ip address・ip access-group GUEST-IN in）・ip dhcp pool GUEST-POOL・Gi1/0/1 に allowed vlan add 30
2. WLC1：vlan 30（name GUEST）、Te0/0/0 に allowed vlan add 30
3. WLC1：wlan GUEST 2 MINATO-GUEST（no security wpa akm dot1x・no security wpa wpa2 ciphers aes・no security wpa wpa2・no security wpa・no shutdown）→ wireless profile policy PP-GUEST（vlan 30・no shutdown）→ wireless tag policy PT-HQ（wlan GUEST policy PP-GUEST）
4. GUEST1：Wi-Fi で MINATO-GUEST → ipconfig・ping 198.51.100.10・ping 10.180.100.10

### つまずきやすい点

- WLC が端末の VLAN に出すには、WLC1 にその VLAN があり、上のトランクで許可されていること。どちらかが欠けると、SSID にはつながるのにアドレスが取れない
- switchport trunk allowed vlan 30（add を付けない）は、ほかの VLAN を消してしまう
- ACL の 1 行目で DHCP（bootps＝67）を許可しないと、ゲストはアドレスも取れない（DHCP の要求は SVI に入ってくる）
- ACL は上から順。deny 10.0.0.0/8 を permit ip any any より前に
- ポリシータグは「足す」。wireless tag policy PT-HQ に入って wlan GUEST policy PP-GUEST の 1 行を足す（作り直さない）

### 確認項目

- [ ] show wlan summary に MINATO-GUEST（[open]）。show wireless tag policy detailed PT-HQ に STAFF と GUEST
- [ ] GUEST1 の ipconfig が 10.180.30.x、ping 198.51.100.10 は届き、ping 10.180.100.10 は届かない
- [ ] NOTE1 は 198.51.100.10 にも 10.180.100.10 にも届く
- [ ] show wireless client summary に 2 台（WLAN 1 と WLAN 2）

<!--SEC 181-->
## お題 181 802.1X と ISE（WPA2-Enterprise と VLAN の割り当て）

社員の PC を、共通のキー（PSK）ではなく、一人ひとりのユーザー名とパスワードでつなぎます。WLC が RADIUS で ISE に問い合わせ、ISE は「この人は営業だから VLAN SALES」と答えます。WLC がその答えを使うと、同じ SSID でも部署ごとに VLAN が分かれます。

### 機器と配線

お題 179 の完成形に ISE1（10.181.100.20、Cisco ISE）と、ノート PC の SALES1・DEV1 を足しました。CORE には VLAN 40（SALES、10.181.40.0/24）・50（DEV、10.181.50.0/24）の SVI と DHCP があり、WLC1 へのトランクも 10・20・40・50 を通してあります。ISE1 の画面のログインは admin／Minato#Ise181。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | CORE | GigabitEthernet1/0/4 | ISE1 | Ethernet0（VLAN 100） |
| 2 | ほかはお題 179 と同じ | | | |

### 要件

1. WLC1 で AAA を有効にし、RADIUS サーバー ISE1、サーバーグループ ISE-GRP、802.1X の認証リスト WLAN-DOT1X を作る
2. ISE1 に WLC1 をネットワークデバイスとして登録し、ユーザー sales01（グループ SALES）・dev01（DEV）、認可プロファイル WL-SALES（VLAN SALES）・WL-DEV（VLAN DEV）と、グループで分ける認可ルールを作る
3. WLC1 に vlan 40（SALES）・50（DEV）を作る
4. WLAN CORP（ID 3・SSID MINATO-CORP・802.1X・認証リスト WLAN-DOT1X）と、ポリシープロファイル PP-CORP（VLAN 40・AAA Override）を作り、PT-HQ に足す
5. SALES1 は sales01 で 10.181.40.x、DEV1 は dev01 で 10.181.50.x になる。パスワードを間違えるとつながらない

### パラメータシート

| 項目 | 値 |
| --- | --- |
| RADIUS サーバー | ISE1：10.181.100.20、認証 1812・アカウンティング 1813、共有シークレット Minato#Rad181 |
| AAA | aaa new-model、aaa group server radius ISE-GRP（server name ISE1）、aaa authentication dot1x WLAN-DOT1X group ISE-GRP |
| ISE のネットワークデバイス | WLC1、10.181.10.5、共有シークレット Minato#Rad181 |
| ISE のユーザー | sales01（Minato#Sales1、SALES）、dev01（Minato#Dev01、DEV） |
| 認可プロファイル | WL-SALES：VLAN SALES、WL-DEV：VLAN DEV |
| 認可ルール | WL-SALES：ユーザーのグループ SALES → WL-SALES、WL-DEV：DEV → WL-DEV |
| WLC1 の VLAN | 40 name SALES、50 name DEV（ISE は VLAN を名前で返すので、名前を合わせる） |
| WLAN | プロファイル CORP、ID 3、SSID MINATO-CORP、WPA2・AES・AKM 802.1X、security dot1x authentication-list WLAN-DOT1X |
| ポリシープロファイル | PP-CORP：VLAN 40（ISE が何も返さないとき）、aaa-override |

### 進める順番

1. WLC1：aaa new-model → radius server ISE1（address ipv4 10.181.100.20 auth-port 1812 acct-port 1813・key Minato#Rad181）→ aaa group server radius ISE-GRP（server name ISE1）→ aaa authentication dot1x WLAN-DOT1X group ISE-GRP
2. ISE1（ダブルクリック）：Administration › Network Resources › Network Devices に WLC1、Administration › Identity Management に 2 人、Policy › Policy Elements › Results に認可プロファイル、Policy › Policy Sets › Default に認可ルール
3. WLC1：vlan 40・50（name）→ wlan CORP 3 MINATO-CORP（security dot1x authentication-list WLAN-DOT1X・no shutdown）→ wireless profile policy PP-CORP（vlan 40・aaa-override・no shutdown）→ PT-HQ に wlan CORP policy PP-CORP
4. SALES1・DEV1：Wi-Fi で MINATO-CORP → ユーザー名とパスワード → ipconfig
5. WLC1：show wireless client mac-address <MAC> detail（Client Username・VLAN）、ISE1：Operations › RADIUS › Live Logs

### つまずきやすい点

- WLAN の認証リストの名前と aaa authentication dot1x の名前が違うと、問い合わせ先がない
- ISE は「知らない機器」からの RADIUS に答えない（Live Logs の 11007）。共有シークレットが WLC と ISE で違うと 11036
- ISE が VLAN を返しても、ポリシープロファイルに aaa-override がないと WLC は使わない（全員 VLAN 40 になる）
- ISE が名前（SALES）で返すなら、WLC1 にその名前の VLAN がいる。ない名前だとポリシープロファイルの VLAN になる
- トランクと CORE の SVI は用意済み。WLC1 の vlan 40・50 を作り忘れると、ISE で通ってもアドレスが取れない

### 確認項目

- [ ] show running-config | include aaa|radius に、認証リスト WLAN-DOT1X と ISE-GRP
- [ ] show wlan summary に MINATO-CORP（[WPA2][802.1x][AES]）、show wireless profile policy detailed PP-CORP の AAA Override が ENABLED
- [ ] SALES1 が 10.181.40.x、DEV1 が 10.181.50.x。show wireless client mac-address 8c8d.288d.4312 detail で Client Username dev01・VLAN DEV
- [ ] DEV1 でパスワードを間違えると disconnected（ISE1 の Live Logs に Fail 22040）。正しく入れ直すとつながる

<!--SEC 182-->
## お題 182 拠点の FlexConnect（ローカルスイッチング）

WAN の先の拠点にも、本社の WLC1 で管理する AP を置きます。ローカルモードのままだと、拠点の端末の通信も全部 WAN を通って本社の WLC まで行って戻ってきます。FlexConnect にすると、端末の通信は AP のつながる拠点のスイッチにそのまま出て（ローカルスイッチング）、拠点のプリンターへは拠点の中で届きます。WAN が切れても、PSK の SSID は使い続けられます。

### 機器と配線

本社：CORE・WLC1（MINATO-STAFF・PP-STAFF・PT-HQ は作成済み）・SRV1（10.182.100.10）。拠点：BR-RTR、BR-SW（Catalyst 2960）、AP-BR-01・AP-BR-02（つないだだけ）、BR-PRN（10.182.120.50）、ノート PC の NOTE-BR1・NOTE-BR2。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | CORE | GigabitEthernet1/0/8（10.182.255.1/30） | BR-RTR | GigabitEthernet0/0（10.182.255.2/30） |
| 2 | BR-RTR | GigabitEthernet0/1（.110 ネイティブ・.120） | BR-SW | GigabitEthernet0/1（トランク、ネイティブ VLAN 110） |
| 3 | BR-SW | FastEthernet0/1・0/2 | AP-BR-01・AP-BR-02 | GigabitEthernet0 |
| 4 | BR-SW | FastEthernet0/8（VLAN 120） | BR-PRN | Ethernet0 |

### 要件

1. BR-SW の AP のポートをトランク（ネイティブ VLAN 110・許可 110,120）にする。AP は VLAN 110 の DHCP（BR-RTR、option 43 で WLC1 10.182.10.5）で本社の WLC1 に登録する
2. Flex プロファイル FP-BRANCH：ネイティブ VLAN 110、VLAN 名 BR-STAFF ＝ 120
3. サイトタグ ST-BRANCH：FP-BRANCH を使い、ローカルサイトにしない（FlexConnect にする）
4. ポリシープロファイル PP-BR-STAFF：VLAN BR-STAFF、中央スイッチングしない（no central switching・no central dhcp・no central association）
5. ポリシータグ PT-BRANCH：STAFF → PP-BR-STAFF。AP-BR-01・02 に PT-BRANCH と ST-BRANCH を付ける
6. NOTE-BR1・2 は MINATO-STAFF で 10.182.120.x を取り、BR-PRN に届く。SRV1 への tracert の最初が 10.182.120.1（BR-RTR）

### パラメータシート

| 項目 | 値 |
| --- | --- |
| 拠点の VLAN | 110 AP 10.182.110.0/24（BR-RTR Gi0/1.110、ネイティブ）、120 BR-STAFF 10.182.120.0/24（Gi0/1.120） |
| 拠点の DHCP（BR-RTR） | BR-AP 10.182.110.0/24＋option 43 hex f104.0ab6.0a05、BR-STAFF 10.182.120.0/24（.1〜.99 は除く） |
| BR-SW の AP のポート | Fa0/1・Fa0/2：switchport mode trunk、native vlan 110、allowed vlan 110,120 |
| AP | AP-BR-01：00a2.ee66.4765、AP-BR-02：00a2.eeed.b1a4 |
| Flex プロファイル | FP-BRANCH：native-vlan-id 110、vlan-name BR-STAFF → vlan-id 120 |
| サイトタグ | ST-BRANCH：flex-profile FP-BRANCH、no local-site |
| ポリシープロファイル | PP-BR-STAFF：vlan BR-STAFF、no central switching・no central dhcp・no central association |
| ポリシータグ | PT-BRANCH：wlan STAFF policy PP-BR-STAFF |
| WLAN | 本社と同じ STAFF（MINATO-STAFF、キー Minato#Staff182） |

### 進める順番

1. BR-SW：interface range Fa0/1 - 2 → switchport mode trunk・native vlan 110・allowed vlan 110,120。10 秒ほどで AP がアドレスを取り、WLC1 に登録（show ap summary。このときはまだローカルモード）
2. WLC1：wireless profile flex FP-BRANCH（native-vlan-id 110・vlan-name BR-STAFF → vlan-id 120）
3. WLC1：wireless tag site ST-BRANCH（flex-profile FP-BRANCH・no local-site）
4. WLC1：wireless profile policy PP-BR-STAFF（no central switching ほか・vlan BR-STAFF・no shutdown）→ wireless tag policy PT-BRANCH（wlan STAFF policy PP-BR-STAFF）
5. WLC1：ap 00a2.ee66.4765（policy-tag PT-BRANCH・site-tag ST-BRANCH）、AP-BR-02 も → show ap name AP-BR-01 config general（AP Mode FlexConnect）
6. NOTE-BR1・2：MINATO-STAFF → ipconfig・ping 10.182.120.50・tracert 10.182.100.10

### つまずきやすい点

- AP 自身は VLAN を付けずに（ネイティブで）送る。スイッチのネイティブ VLAN と、Flex プロファイルの native-vlan-id をそろえる
- ローカルスイッチングの VLAN（120）は AP のポートからタグ付きで出る。スイッチのトランクで許可していないと、つながるのにアドレスが取れない
- ポリシープロファイルの VLAN を名前（BR-STAFF）で書いたら、Flex プロファイルに vlan-name で同じ名前がいる
- サイトタグを付けないと default-site-tag（ローカルサイト）のままで、ローカルモード。no local-site を忘れても同じ
- タグを変えると AP は入り直す（このラボではすぐ）。端末もつなぎ直す

### 確認項目

- [ ] show ap summary に AP-BR-01・02（Registered）。show ap tag summary に ST-BRANCH・PT-BRANCH
- [ ] show ap name AP-BR-01 config general の AP Mode が FlexConnect、Flex Profile が FP-BRANCH
- [ ] NOTE-BR1・2 の ipconfig が 10.182.120.x、BR-PRN に ping が届く。tracert 10.182.100.10 の最初が 10.182.120.1
- [ ] show wireless client mac-address 8c8d.2844.60a4 detail の FlexConnect Data Switching が Local、VLAN BR-STAFF

<!--SEC 183-->
## お題 183 電波の設計とローミング（チャネル・出力・使用率）

本社 2F の AP 3 台が、仮置きのまま 5 GHz は全部チャネル 36、2.4 GHz は全部 1 になっていて、Wi-Fi が遅いと言われています。近くの AP が同じチャネルだと電波を取り合います。設計どおり重ならないチャネルと、強すぎない出力にして、端末が動いても隣の AP に乗り換えてつながり続けることを確かめます。

### 機器と配線

CORE・WLC1・SRV1・ACC-2F（Catalyst 9200）、AP-2F-01・02・03（登録済み・PT-HQ 付き、横に 50 m おき）、NOTE1（AP-2F-01 の近く）・NOTE2（AP-2F-02 の近く）が MINATO-STAFF につながっています。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | ACC-2F | GigabitEthernet1/0/1〜1/0/3 | AP-2F-01〜03 | GigabitEthernet0（VLAN 11） |
| 2 | ほかはお題 179 と同じ（ACC-1F の代わりに ACC-2F） | | | |

### 要件

1. いまの電波を見る：チャネル・出力・チャネル使用率・近くの AP。NOTE2 から SRV1 への ping が遅い・落ちる
2. 5 GHz：AP-2F-01 ch36・AP-2F-02 ch44・AP-2F-03 ch52、出力レベル 2（17 dBm）
3. 2.4 GHz：ch1・ch6・ch11、出力レベル 3（11 dBm）
4. 設置場所（location）：2F-West・2F-Center・2F-East
5. NOTE2 の ping が落ちなくなり、使用率が下がる（Load Profile Passed）
6. NOTE1 を AP-2F-03 の近くへ動かすと AP-2F-03 にローミングし、アドレスはそのまま

### パラメータシート

| AP | 5 GHz | 2.4 GHz | 場所 |
| --- | --- | --- | --- |
| AP-2F-01（00a2.ee7b.48c5） | ch36・レベル 2 | ch1・レベル 3 | 2F-West |
| AP-2F-02（00a2.ee41.3204） | ch44・レベル 2 | ch6・レベル 3 | 2F-Center |
| AP-2F-03（00a2.ee99.04ab） | ch52・レベル 2 | ch11・レベル 3 | 2F-East |

### 進める順番

1. WLC1：show ap dot11 5ghz summary・show ap auto-rf dot11 5ghz（Channel Utilization・Nearby APs）。NOTE2 で ping 10.183.100.10
2. WLC1（特権モード）：ap name AP-2F-01 dot11 5ghz channel 36、… txpower 2（3 台）。2.4 GHz は dot11 24ghz channel 1・txpower 3。画面なら AP を選んで「電波」の欄
3. WLC1：ap name AP-2F-01 location 2F-West（3 台）
4. もう一度 show ap dot11 5ghz summary・show ap auto-rf dot11 5ghz、NOTE2 で ping
5. キャンバスで NOTE1 を AP-2F-03 の下へドラッグ → show wireless client mac-address 8c8d.28f1.9755 detail（AP Name・Move Count）

### つまずきやすい点

- 5 GHz の隣り合うチャネル（36・40・44…）は重ならない。2.4 GHz で重ならないのは 1・6・11 の 3 つだけ
- 出力は強いほどよいわけではない。強すぎると遠くの AP まで同じチャネルに聞こえて干渉し、端末も遠くの AP にしがみつく
- チャネルを手で決めた AP は RRM（DCA）の対象外。* が付いているのは RRM が決めたもの。自動に戻すのは channel global
- ローミングするかは端末が決める。今の AP の電波が弱く（-70 dBm くらい）なり、もっと強い AP があるとき乗り換える
- 同じ WLC で同じ VLAN のあいだのローミングなら、アドレスは変わらない（Move Count が増える）

### 確認項目

- [ ] 直す前：show ap dot11 5ghz summary で 3 台とも (36)、show ap auto-rf dot11 5ghz の Load Profile が Failed、NOTE2 の ping に Request timed out
- [ ] show ap dot11 5ghz summary が (36)・(44)・(52)、2/8 (17 dBm)。24ghz は (1)・(6)・(11)、3/8 (11 dBm)
- [ ] show ap summary の Location が 2F-West・2F-Center・2F-East
- [ ] NOTE2 の ping が Lost = 0、netsh wlan show interfaces の Channel が 44
- [ ] NOTE1 を動かすと AP Name が AP-2F-03、Move Count 1、アドレスは 10.183.20.11 のまま
