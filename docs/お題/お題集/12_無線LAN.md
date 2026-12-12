# 無線 LAN

無線 LAN（Catalyst 9800 の WLC と 9120AX の AP、WPA2-PSK・802.1X、FlexConnect、電波の設計とローミング）のお題です。構築のお題 179〜183、障害対応のお題 184〜186。

確かめる項目は、このタブには書かず「試験項目一覧\_無線LAN.xlsx」（Excel、お題ごとのシート）にまとめています。正常系 21・セキュリティ 0・故障試験 10・直したあとの確認 9、合わせて 40 件。結果・実施日・実施者を書き込めます。

進め方・アドレス設計・共通の値・障害対応の進め方と報告書のひな形は はじめに タブ、設定の答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 179 無線 LAN の基本 | AP を WLC に登録し、社員用の SSID（WPA2-PSK）でノート PC をつなぐ | AP のポート、DHCP の option 43、wireless management interface、WLAN・ポリシープロファイル・ポリシータグ・AP のタグ | ★★ | 2 時間 |
| 180 社員とゲストの SSID | ゲスト用の SSID を別の VLAN に分け、社内に入れない | オープンの WLAN、VLAN とトランク、DHCP、ACL | ★★ | 2 時間 |
| 181 802.1X と ISE | ユーザー名とパスワードでつなぎ、部署ごとに VLAN を分ける | RADIUS、aaa authentication dot1x、WPA2-Enterprise、ISE の認可プロファイル、AAA Override | ★★★ | 2〜3 時間 |
| 182 拠点の FlexConnect | 拠点の AP の通信を拠点のスイッチで折り返す | FlexConnect、Flex プロファイル（ネイティブ VLAN・VLAN 名）、サイトタグ、ローカルスイッチング、スタンドアロン | ★★★ | 2〜3 時間 |
| 183 電波の設計とローミング | 同じチャネルで混んでいる AP を、重ならないチャネルと適切な出力にする | 5 GHz・2.4 GHz のチャネル、出力レベル、チャネル使用率、RRM、ローミング | ★★★ | 2 時間 |
| 184 障害対応 88 AP の登録とタグ | お題 179 の完成形に入れた 3 つの障害を直す | AP のポートの VLAN、CAPWAP のポート、AP の交換とタグ | ★★ | 1〜2 時間 |
| 185 障害対応 89 802.1X | お題 181 の完成形に入れた 3 つの障害を直す | ポリシープロファイルの停止、RADIUS の共有シークレット、AAA Override | ★★★ | 1〜2 時間 |
| 186 障害対応 90 拠点と電波 | お題 182 の完成形に入れた 3 つの障害を直す | FlexConnect の VLAN、同一チャネル干渉、AP の出力 | ★★★ | 1〜2 時間 |

## 無線 LAN のお題（179〜186）の進め方

会社の無線 LAN（Wi-Fi）のお題です。お題 179〜183 で、ワイヤレス コントローラー（Cisco Catalyst 9800、以下 WLC）に AP（Catalyst 9120AX）を登録し、社員用・ゲスト用・802.1X の SSID を作り、拠点の AP を FlexConnect にし、電波（チャネルと出力）を設計します。お題 184〜186 は、その完成形に入れた障害を直す障害対応です。

いまの無線 LAN は、AP 1 台ずつに設定を入れるのではなく、WLC に設定をまとめて置きます。AP は電源を入れると DHCP でアドレスを取り、WLC を探して CAPWAP というトンネルで登録し、WLC から SSID などの設定を受け取ります。端末（ノート PC）は AP の電波につなぎ、ふつうはその通信も CAPWAP で WLC まで運ばれて、WLC の VLAN に出ます（ローカルモード）。

作業は 2 通りでできます。WLC のコンソール（コマンド）と、WLC の画面（キャンバスで WLC1 を選ぶと、9800 の Web UI と同じ設定ができる「ワイヤレス」の欄が出ます）です。AP は選ぶと状態と「見つからない理由」、電波の設定が出ます。AP のコンソールは Cisco／Cisco でログインし、enable のパスワードも Cisco です。端末（ノート PC）は、選ぶと「Wi-Fi」の欄に見えるネットワークが並び、そこからつなぎます（コマンドなら netsh wlan）。キャンバスの点線の円は AP の電波が届く範囲（5 GHz で -72 dBm まで）、端末から AP への点線はつながっている先です。端末をドラッグすると電波の強さが変わり、ローミングします。

アドレスは、お題 179 が 10.179.x.0/24、…、お題 183 が 10.183.x.0/24 です（お題の番号がそのまま第 2 オクテット）。本社の VLAN は 10＝WLC の管理（WLC1 は .10.5）、11＝AP、20＝社員（STAFF）、30＝ゲスト、40・50＝営業・開発（802.1X）、100＝サーバー（SRV1 は .100.10）で、どれも CORE（Catalyst 9400）の SVI が .1、DHCP も CORE です。PSK は Minato#Staff179 のように、お題の番号が付きます。機器の名前でのログインはなく、コンソールはパスワードなしで開きます。

構築のお題（179〜183）の最後に、「考えてみよう」（なぜその設定・その順番にするのか）と「変更課題」（要件が変わったときに自分で設定を直す）があります。答えは解答例タブの各お題の最後です。

### 無線 LAN の考え方

| 言葉 | 意味 |
| --- | --- |
| SSID | 無線のネットワークの名前（MINATO-STAFF など）。端末の Wi-Fi の一覧に出る |
| WLC と AP | WLC（ワイヤレス コントローラー）が設定と端末をまとめて管理し、AP（アクセスポイント）は電波を出す。AP は WLC に登録（Join）してはじめて SSID を出す |
| CAPWAP | AP と WLC のあいだのトンネル。制御は UDP 5246、データ（端末の通信）は UDP 5247。途中の ACL で止めると AP は登録できない |
| WLC の見つけ方 | AP は ① capwap ap primary-base で決めた WLC、② DHCP の option 43 で教わった WLC、③ 同じサブネットにいる WLC（ブロードキャスト）の順に探す。option 43 は f1＋長さ＋WLC のアドレスの 16 進（10.179.10.5 なら f104.0ab3.0a05） |
| 管理インターフェース | WLC が AP と話すアドレス（wireless management interface Vlan10）。これがないと AP は登録できない |
| WLAN | SSID とセキュリティの設定（プロファイル名・ID・SSID、PSK か 802.1X かオープン）。shutdown のまま作られるので no shutdown がいる |
| ポリシープロファイル | 端末をどの VLAN に入れるか、中央スイッチングか、AAA Override を使うか。これも no shutdown がいる |
| ポリシータグ | 「この WLAN をこのポリシープロファイルで出す」の組の集まり。AP に付けると、その AP がその SSID を出す |
| サイトタグ・RF タグ | サイトタグはローカルモードか FlexConnect か（と Flex プロファイル）、RF タグは電波の方針。付けないと default-site-tag・default-rf-tag |
| AP のタグ（ap MAC） | どの AP にどのタグを付けるかを、AP の Ethernet の MAC アドレスで決める。付けない AP は default-policy-tag（WLAN ID 1〜16 を default-policy-profile ＝ VLAN 1 で出す） |
| ローカルモードと FlexConnect | ローカルモードは端末の通信を CAPWAP で WLC まで運び、WLC の VLAN に出す。FlexConnect（拠点向け）は、ローカルスイッチングの WLAN の通信を AP のつながるスイッチのポートに、端末の VLAN のタグを付けて出す。WLC と切れても PSK の SSID は出し続ける（スタンドアロン） |
| 802.1X（WPA2-Enterprise） | 端末ごとにユーザー名とパスワードで認証する方式。WLC が RADIUS で ISE に問い合わせる。ISE が返す VLAN（認可プロファイル）を使うには、ポリシープロファイルの aaa-override |
| RSSI | 端末が受ける電波の強さ（dBm、0 に近いほど強い）。-67 以上なら快適、-72 くらいまでがふつう、-80 より弱いとつながらない |
| チャネルと干渉 | 近くの AP が同じチャネルだと電波を取り合い（同一チャネル干渉）、チャネル使用率が上がって遅くなる。5 GHz は 36・44・52 のように離す、2.4 GHz は 1・6・11 |
| 出力レベル | AP の電波の強さ。1 がいちばん強い（5 GHz で 20 dBm）、1 つ上がるごとに 3 dB 弱くなる。auto（TPC）か固定 |
| RRM（DCA・TPC） | WLC がチャネル（DCA）と出力（TPC）を自動で決める仕組み。チャネルを固定した AP は対象外。channel global で自動に戻る |
| ローミング | 端末が動いて今の AP の電波が弱くなったら、もっと強い AP につなぎ直すこと。同じ WLC・同じ VLAN ならアドレスはそのまま |

ポート（このラボで通すもの）：

| ポート | 名前 | 向き |
| --- | --- | --- |
| 67/udp・68/udp | DHCP | AP・端末 → DHCP サーバー（CORE の SVI など） |
| 5246/udp | CAPWAP 制御 | AP → WLC の管理インターフェース |
| 5247/udp | CAPWAP データ | AP → WLC の管理インターフェース |
| 1812/udp・1813/udp | RADIUS（認証・アカウンティング） | WLC → ISE |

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

### 考えてみよう

答えは「解答例」タブのお題 179 の最後にあります。

1. AP 用の DHCP に option 43（WLC1 のアドレス）を入れたのはなぜですか。ないと AP はどうなりますか。
2. AP のポートは VLAN 11 の access、WLC1 のポートはトランクにしました。NOTE1 の通信は、AP からどこを通って SRV1 まで行きますか（ローカルモードの AP）。
3. WLAN・ポリシープロファイル・ポリシータグ・AP のタグ、と 4 つに分けているのはなぜですか。1 つにまとめた場合と比べてください。

### 変更課題

MINATO-STAFF のキーが社外に漏れたため、キーを Minato#Staff2027 に変えてください。変えると今つながっている端末はすべて切れます（全員に新しいキーを配る想定）。

- 確かめ方：変えた直後の `show wireless client summary` が 0 台。NOTE1 を新しいキーでつなぎ直すと SRV1 に届く。NOTE2 は古いキー（Minato#Staff179）ではつながらず（disconnected）、新しいキーならつながる
- ヒント：WLAN をいったん shutdown してからキーを変え、no shutdown します

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_無線LAN.xlsx」の「お題 179」シートにあります。

## お題 180 社員とゲストの SSID（VLAN 分けと ACL）

来客用の Wi-Fi を作ります。ゲストは社員と別の VLAN（30）に入れ、インターネット（ここでは EXT-SRV）には出られるが社内のサーバーには入れないようにします。SSID を分けるだけでは足りず、VLAN・DHCP・ACL まで含めて「分ける」のが大事です。

### 機器と配線

お題 179 の完成形（AP-1F-01・02、MINATO-STAFF、NOTE1 がつながっている）に、EDGE（インターネットの出口）と EXT-SRV（198.51.100.10、インターネットのサーバーの代わり）、ゲストのノート PC GUEST1 を足しました。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | CORE | GigabitEthernet1/0/8（10.180.255.1/30） | EDGE | GigabitEthernet0/0（10.180.255.2/30） |
| 2 | EDGE | GigabitEthernet0/1（198.51.100.1/24） | EXT-SRV | Ethernet0 |
| 3 | ほかはお題 179 と同じ |  |  |  |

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

### 考えてみよう

答えは「解答例」タブのお題 180 の最後にあります。

1. ACL GUEST-IN の最初に `permit udp any any eq bootps` を書いたのはなぜですか。この行がないと、どんなときに困りますか（DHCP の更新の宛先を考えてください）。
2. ACL を Vlan30 の in（ゲストから入ってくる向き）に付けたのはなぜですか。
3. ゲストの SSID をオープン（暗号化なし）にすると、どんな危険がありますか。本番ではどうしますか。

### 変更課題

ゲストにも、社内の案内ページ（SRV1 の Web、TCP 80）だけは見せることになりました。ACL GUEST-IN の deny の前に 1 行足してください。社内のほかの通信は今までどおり止めます。

- 確かめ方：GUEST1 から `curl http://10.180.100.10/` で SRV1 のページ（前は「Couldn't connect to server」）。`ping 10.180.100.10` は届かないまま。EXT-SRV は今までどおり見える
- ヒント：名前付き ACL は、行の番号（シーケンス番号）を付けると行と行の間に入れられます（10 と 20 の間なら 15）

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_無線LAN.xlsx」の「お題 180」シートにあります。

## お題 181 802.1X と ISE（WPA2-Enterprise と VLAN の割り当て）

社員の PC を、共通のキー（PSK）ではなく、一人ひとりのユーザー名とパスワードでつなぎます。WLC が RADIUS で ISE に問い合わせ、ISE は「この人は営業だから VLAN SALES」と答えます。WLC がその答えを使うと、同じ SSID でも部署ごとに VLAN が分かれます。

### 機器と配線

お題 179 の完成形に ISE1（10.181.100.20、Cisco ISE）と、ノート PC の SALES1・DEV1 を足しました。CORE には VLAN 40（SALES、10.181.40.0/24）・50（DEV、10.181.50.0/24）の SVI と DHCP があり、WLC1 へのトランクも 10・20・40・50 を通してあります。ISE1 の画面のログインは admin／Minato#Ise181。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | CORE | GigabitEthernet1/0/4 | ISE1 | Ethernet0（VLAN 100） |
| 2 | ほかはお題 179 と同じ |  |  |  |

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
2. ISE1（ダブルクリック）：Administration › Network Resources › Network Devices に WLC1、Identities › Users に 2 人、Policy › Results に認可プロファイル、Policy › Policy Sets に認可ルール
3. WLC1：vlan 40・50（name）→ wlan CORP 3 MINATO-CORP（security dot1x authentication-list WLAN-DOT1X・no shutdown）→ wireless profile policy PP-CORP（vlan 40・aaa-override・no shutdown）→ PT-HQ に wlan CORP policy PP-CORP
4. SALES1・DEV1：Wi-Fi で MINATO-CORP → ユーザー名とパスワード → ipconfig
5. WLC1：show wireless client mac-address \<MAC> detail（Client Username・VLAN）、ISE1：Operations › RADIUS › Live Logs

### つまずきやすい点

- WLAN の認証リストの名前と aaa authentication dot1x の名前が違うと、問い合わせ先がない
- ISE は「知らない機器」からの RADIUS に答えない（Live Logs の 11007）。共有シークレットが WLC と ISE で違うと 11036
- ISE が VLAN を返しても、ポリシープロファイルに aaa-override がないと WLC は使わない（全員 VLAN 40 になる）
- ISE が名前（SALES）で返すなら、WLC1 にその名前の VLAN がいる。ない名前だとポリシープロファイルの VLAN になる
- トランクと CORE の SVI は用意済み。WLC1 の vlan 40・50 を作り忘れると、ISE で通ってもアドレスが取れない

### 考えてみよう

答えは「解答例」タブのお題 181 の最後にあります。

1. ISE は VLAN を名前（SALES）で返します。WLC1 の VLAN 40 に name SALES を付けないと、どうなりますか。番号ではなく名前で返すと、何がよいですか。
2. PP-CORP の aaa-override を付けないと、SALES1・DEV1 はどの VLAN に入りますか。
3. 802.1X（一人ひとりのユーザー名とパスワード）は、PSK（みんなで同じキー）と比べて何がよいですか。お題 179 の変更課題（キーが漏れた）と比べて考えてください。

### 変更課題

総務部（GA）ができました。VLAN 60（GA、10.181.60.0/24）を作り、総務のユーザー ga01（パスワード Minato#Ga0001、グループ GA）が MINATO-CORP につなぐと VLAN GA に入るようにしてください。

- 確かめ方：DEV1 を ga01 でつなぎ直すと 10.181.60.x を取り、SRV1（10.181.100.10）に届く。WLC1 の `show wireless client mac-address 8c8d.288d.4312 detail` に Client Username : ga01・VLAN : GA
- ヒント：直すのは 3 台です。CORE（VLAN・SVI・DHCP・WLC1 へのトランク）、WLC1（vlan 60 name GA・トランク）、ISE1（グループ・ユーザー・認可プロファイル・認可ルール）。WLAN とポリシープロファイルは変えなくて大丈夫です

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_無線LAN.xlsx」の「お題 181」シートにあります。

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

### 考えてみよう

答えは「解答例」タブのお題 182 の最後にあります。

1. お題 179（ローカルモード）では AP のポートを access にしましたが、FlexConnect の AP のポートはトランクにしました。なぜですか。
2. 本社との WAN が切れたとき、拠点の MINATO-STAFF（PSK）はどうなりますか。802.1X（ISE は本社）の SSID ならどうなりますか。
3. ローカルスイッチング（拠点で出す）と中央スイッチング（WLC まで運ぶ）は、それぞれどんなときに選びますか。

### 変更課題

拠点にもゲスト用の SSID MINATO-GUEST（オープン）を出し、ローカルスイッチングで拠点の VLAN 130（BR-GUEST、10.182.130.0/24、ゲートウェイ BR-RTR の 10.182.130.1）に入れてください。ゲストは社内（10.0.0.0/8）には行かせません（BR-RTR の ACL BR-GUEST-IN）。

- 確かめ方：NOTE-BR2 を MINATO-GUEST につなぐと 10.182.130.x を取る。BR-PRN（10.182.120.50）・SRV1 には届かない。WLC1 の端末の詳細で VLAN : BR-GUEST・FlexConnect Data Switching : Local。NOTE-BR1（MINATO-STAFF）は今までどおり BR-PRN に届く
- ヒント：VLAN 130 を通すのは AP のポートだけではありません。WLC1 で作る・直すのは、WLAN・Flex プロファイルの VLAN 名・ポリシープロファイル・ポリシータグの 4 つです

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_無線LAN.xlsx」の「お題 182」シートにあります。

## お題 183 電波の設計とローミング（チャネル・出力・使用率）

本社 2F の AP 3 台が、仮置きのまま 5 GHz は全部チャネル 36、2.4 GHz は全部 1 になっていて、Wi-Fi が遅いと言われています。近くの AP が同じチャネルだと電波を取り合います。設計どおり重ならないチャネルと、強すぎない出力にして、端末が動いても隣の AP に乗り換えてつながり続けることを確かめます。

### 機器と配線

CORE・WLC1・SRV1・ACC-2F（Catalyst 9200）、AP-2F-01・02・03（登録済み・PT-HQ 付き、横に 50 m おき）、NOTE1（AP-2F-01 の近く）・NOTE2（AP-2F-02 の近く）が MINATO-STAFF につながっています。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | ACC-2F | GigabitEthernet1/0/1〜1/0/3 | AP-2F-01〜03 | GigabitEthernet0（VLAN 11） |
| 2 | ほかはお題 179 と同じ（ACC-1F の代わりに ACC-2F） |  |  |  |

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
- チャネルを手で決めた AP は RRM（DCA）の対象外。\* が付いているのは RRM が決めたもの。自動に戻すのは channel global
- ローミングするかは端末が決める。今の AP の電波が弱く（-70 dBm くらい）なり、もっと強い AP があるとき乗り換える
- 同じ WLC で同じ VLAN のあいだのローミングなら、アドレスは変わらない（Move Count が増える）

### 考えてみよう

答えは「解答例」タブのお題 183 の最後にあります。

1. 5 GHz のチャネルを、隣どうしの 36・40・44 ではなく、36・44・52 と 1 つおきにしたのはなぜですか。
2. 出力を最大（レベル 1）にしないのはなぜですか。強すぎると何が困りますか。
3. 2.4 GHz で 1・6・11 の 3 つだけを使うのはなぜですか。

### 変更課題

AP-2F-02 が故障した（交換まで 1 週間かかる）想定です。AP-2F-02 の電波（5 GHz・2.4 GHz）を止め、両隣の AP-2F-01・03 の出力を 5 GHz・2.4 GHz ともレベル 1 に上げて、穴を埋めてください。交換が済んだら設計の値に戻します。

- 確かめ方：`show ap dot11 5ghz summary` で AP-2F-02 が Disabled・Down、AP-2F-01・03 が 1/8 (20 dBm)。NOTE2 は AP-2F-01 か 03 につながり、SRV1 への ping が通る。戻したあとは 3 台とも Enabled・Up で、5 GHz はレベル 2、2.4 GHz はレベル 3
- ヒント：電波を止めるのは `ap name AP-2F-02 dot11 5ghz shutdown`、戻すのは `ap name AP-2F-02 no dot11 5ghz shutdown`（2.4 GHz は 24ghz）

### 確かめる項目

確認項目・セキュリティ試験・故障試験は「試験項目一覧\_無線LAN.xlsx」の「お題 183」シートにあります。

## お題 184 障害対応 88 AP の登録とタグ

お題 179 を解答例どおりに仕上げた本社 1F（WLC1・AP-1F-01・02・MINATO-STAFF）で起きた障害です。無線の問い合わせは、まず端末で「SSID が見えない／見えるがつながらない／つながるがアドレスが取れない」のどれかに分けます。SSID が見えないなら AP（WLC1 の show ap summary、AP の画面の理由）、アドレスが取れないなら端末の VLAN（AP のタグとポリシープロファイル）を見ます。

### 184-1 増設した AP が WLC に出てこない

> 申告（総務）：1F の奥に AP を 1 台増やした（AP-1F-03 にする予定）。ACC-1F の Gi1/0/3 につないで 10 分たつが、WLC1 の show ap summary に出てこない。近くの NOTE3 は MINATO-STAFF につながるが電波が弱くて遅い。作業記録：Gi1/0/3 の設定は、ほかの AP のポートと同じにしたつもり。

ヒント：AP の画面（またはコンソールの show ip interface brief）でアドレスを見る。169.254 なら DHCP が取れていない。ACC-1F の Gi1/0/3 の VLAN と、上り（CORE へのトランク）で通している VLAN。登録できたあとも、タグを付けないと MINATO-STAFF は VLAN 1 で出る。

### 184-2 1F の Wi-Fi が全部使えない

> 申告（総務）：今朝から 1F の Wi-Fi（MINATO-STAFF）がだれも使えない。SSID も見えない。作業記録：昨夜、セキュリティ強化で AP 用の VLAN 11 から社内へ出られる通信を DHCP と ping だけにした（CORE の ACL）。

ヒント：AP から WLC1 へ ping は届く（AP のコンソールで ping 10.179.10.5）のに、show capwap client rcb は DOWN。AP と WLC が話すのは UDP 5246（制御）と 5247（データ）。ACL の deny の前に足す。

### 184-3 AP を交換したらアドレスが取れない

> 申告（総務）：壊れた AP-1F-02 を予備の AP と交換した（同じ ACC-1F の Gi1/0/2 につないだ）。それから AP-1F-02 の近くの NOTE2 は MINATO-STAFF につながるのに、アドレスが 169.254.x.x になる。AP-1F-01 の近くの NOTE1 は大丈夫。

ヒント：show ap tag summary の Tag Source（Static／Default）。タグは AP の MAC アドレスに付けている。交換した AP は MAC が変わる。default-policy-tag の MINATO-STAFF はどの VLAN に出る？

### 直したあとの確認

申告ごとの確認（3 件）は「試験項目一覧\_無線LAN.xlsx」の「お題 184」シートにあります。

## お題 185 障害対応 89 802.1X

お題 181 を解答例どおりに仕上げた 802.1X の SSID（MINATO-CORP、ISE1 で営業は VLAN 40・開発は VLAN 50）で起きた障害です。802.1X の問い合わせは、SSID が見えるか → ISE1 の RADIUS Live Logs に記録があるか・その Failure Reason → 通ったなら WLC1 が受け取った VLAN（show wireless client mac-address … detail）の順に見ます。

### 185-1 MINATO-CORP が見えない

> 申告（情報システム）：MINATO-CORP（802.1X）が、どの PC の Wi-Fi の一覧にも出てこない。MINATO-STAFF は見える。作業記録：PP-CORP に説明（description）を書き足した。WLAN CORP は show wlan summary で UP になっている。

ヒント：AP が SSID を出すのは「WLAN」と「ポリシープロファイル」の両方が有効なとき。show wireless profile policy summary の Status。

### 185-2 朝から MINATO-CORP にだれもつながらない

> 申告（情報システム）：今朝から MINATO-CORP にだれもつながらない（sales01・dev01 ともパスワードは合っている）。MINATO-STAFF は使える。作業記録：昨夜、RADIUS の共有シークレットを定期変更した（ISE1 は変えた。WLC1 は今夜変える予定）。

ヒント：ISE1 の Operations › RADIUS › Live Logs の Failure Reason（11036）。ISE1 の Network Devices の WLC1 と、WLC1 の radius server ISE1 の key。

### 185-3 開発部の PC が営業の VLAN になる

> 申告（開発部）：開発部の DEV1（dev01）が MINATO-CORP につなぐと、アドレスが 10.181.40.x（営業の VLAN）になり、開発のサーバーに入れない。ISE1 の RADIUS Live Logs では dev01 は WL-DEV で通っている。作業記録：PP-CORP を作り直した（設定は控えから入れた）。

ヒント：ISE1 は VLAN DEV を返している。WLC1 がそれを使うかは、ポリシープロファイルの AAA Override（show wireless profile policy detailed PP-CORP）。直したら端末をつなぎ直す（wireless client mac-address … deauthenticate でも）。

### 直したあとの確認

申告ごとの確認（3 件）は「試験項目一覧\_無線LAN.xlsx」の「お題 185」シートにあります。

## お題 186 障害対応 90 拠点と電波

お題 182 を解答例どおりに仕上げた拠点（FlexConnect の AP-BR-01・02、MINATO-STAFF は拠点の VLAN 120 にローカルスイッチング）で起きた障害です。FlexConnect の端末の通信は AP のスイッチのポートから出るので、アドレスが取れないときは WLC1 ではなく拠点のスイッチを見ます。遅い・見えないは、電波（チャネル・出力・使用率）を見ます。

### 186-1 拠点の AP-BR-01 の近くでアドレスが取れない

> 申告（拠点）：拠点で、AP-BR-01 の近くの NOTE-BR1 は MINATO-STAFF につながるが、アドレスが 169.254.x.x になる。AP-BR-02 の近くの NOTE-BR2 は大丈夫。作業記録：BR-SW のポートの設定を見直し、使っていない VLAN をトランクから外した。

ヒント：AP 自身はネイティブ VLAN（110）なので登録はできる。端末の VLAN 120 はタグ付きで AP のポートから出る。BR-SW の show interfaces trunk で Fa0/1 と Fa0/2 を比べる。

### 186-2 拠点の Wi-Fi が遅い

> 申告（拠点）：拠点の Wi-Fi がとても遅く、ping がときどき落ちる（NOTE-BR1・NOTE-BR2 とも）。電波は強い。作業記録：先週、拠点の AP のチャネルを固定した（どちらも 5 GHz は 36、2.4 GHz は 1）。

ヒント：show ap dot11 5ghz summary のチャネル、show ap auto-rf dot11 5ghz の Channel Utilization と Nearby APs（同じチャネルの AP が強く聞こえている）。固定をやめて RRM に任せるか、別のチャネルに固定する。

### 186-3 倉庫で Wi-Fi が見えない

> 申告（拠点）：NOTE-BR2 を拠点の倉庫（BR-SW の右奥）に持って行くと、Wi-Fi の一覧に何も出ない。前は倉庫でも使えた。作業記録：隣の会社から電波が強いと言われたので、AP-BR-02 の出力を下げた（2.4 GHz は止めた）。

ヒント：show ap dot11 5ghz summary の Txpwr（8/8 がいちばん弱い）と、24ghz summary の Admin State。出力を自動（txpower auto）に戻し、2.4 GHz を有効にする。キャンバスの電波の円の大きさも変わる。

### 直したあとの確認

申告ごとの確認（3 件）は「試験項目一覧\_無線LAN.xlsx」の「お題 186」シートにあります。
