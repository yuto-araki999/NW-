### 無線 LAN：Catalyst 9800 と 9120AX（お題 179〜186）

パレットの「無線 LAN」に、ワイヤレス コントローラー（WLC、Catalyst 9800-40）・アクセスポイント（AP、Catalyst 9120AXI-Q）・Wi-Fi のノート PC があります。AP はスイッチのポートにつなぐと、DHCP でアドレスを取り、WLC を見つけて CAPWAP で登録します。ノート PC はケーブルなしで、電波の届く AP の SSID につなぎます。キャンバスの点線の円は電波の範囲（5 GHz で -72 dBm まで、5 px が 1 m）、右上の ch はチャネル、端末から AP への点線はつながっている先です。端末をドラッグすると電波の強さが変わり、ローミングします。

| 機器 | 開く画面 | 役割 |
| --- | --- | --- |
| WLC（C9800-40） | ダブルクリックでコンソール（IOS XE 17.12）。選ぶと「ワイヤレス」の欄（9800 の Web UI と同じ設定） | WLAN・ポリシープロファイル・タグ・AP・端末の管理。ポートは TenGigabitEthernet0/0/0〜3（スイッチポート）、管理は SVI |
| AP（C9120AXI-Q） | ダブルクリックでコンソール（Cisco／Cisco、enable も Cisco）。選ぶと状態・理由・電波 | WLC に登録して SSID を出す。ローカルモードか FlexConnect（サイトタグで決まる） |
| ノート PC（Wi-Fi） | ダブルクリックでコマンドプロンプト。選ぶと「Wi-Fi」の欄 | 見えるネットワークに PSK・802.1X・オープンでつなぐ |

#### WLC の設定（グローバル設定モード）

| コマンド | 意味・使い方 |
| --- | --- |
| `wireless management interface VlanN` | AP が登録する管理インターフェース。その SVI にアドレスが要る |
| `wireless country JP` | 国コード。AP の規制ドメイン（-Q は JP）と合わないと登録できない |
| `wlan プロファイル名 ID SSID` | WLAN を作る（shutdown のまま、セキュリティは WPA2・AES・802.1X）。入ると (config-wlan)# |
| `security wpa akm psk`・`no security wpa akm dot1x`・`security wpa psk set-key ascii 0 キー` | WPA2-PSK にする（キーは 8〜63 文字） |
| `security dot1x authentication-list リスト` | 802.1X で使う認証リスト（aaa authentication dot1x の名前） |
| `no security wpa akm dot1x`・`no security wpa wpa2 ciphers aes`・`no security wpa wpa2`・`no security wpa` | オープン（暗号化なし）にする |
| `broadcast-ssid`・`shutdown`・`no shutdown` | SSID を見せる／隠す、WLAN を止める／動かす |
| `wireless profile policy 名前` → `vlan 番号か名前`・`aaa-override`・`no central switching`・`no central dhcp`・`no central association`・`no shutdown` | ポリシープロファイル。端末の VLAN、RADIUS が返す VLAN を使うか、FlexConnect のローカルスイッチング |
| `wireless tag policy 名前` → `wlan WLAN policy ポリシー` | ポリシータグ。WLAN とポリシープロファイルの組を並べる |
| `wireless tag site 名前` → `flex-profile 名前`・`no local-site` | サイトタグ。no local-site で FlexConnect |
| `wireless profile flex 名前` → `native-vlan-id 番号`・`vlan-name 名前` → `vlan-id 番号` | Flex プロファイル。AP のネイティブ VLAN と、VLAN 名と番号の対応 |
| `ap Ethernet の MAC` → `policy-tag`・`site-tag`・`rf-tag` | AP にタグを付ける（MAC は H.H.H。show ap summary の Ethernet MAC） |
| `aaa new-model`・`radius server 名前`（`address ipv4 IP auth-port 1812 acct-port 1813`・`key 鍵`）・`aaa group server radius グループ`（`server name 名前`）・`aaa authentication dot1x リスト group グループ` | 802.1X の問い合わせ先 |
| `ip dhcp pool 名前` → `option 43 hex f104.xxxx.xxxx`（DHCP サーバー側） | AP に WLC のアドレスを教える。f1・04（長さ）・アドレスの 16 進（10.179.10.5 → 0ab3.0a05） |

#### WLC の特権モードのコマンド

| コマンド | 意味・使い方 |
| --- | --- |
| `ap name AP名 name 新しい名前`・`ap name AP名 location 場所` | AP の名前・設置場所を変える |
| `ap name AP名 dot11 5ghz channel 番号`・`… channel global` | チャネルを固定する・RRM（DCA）に戻す。2.4 GHz は dot11 24ghz |
| `ap name AP名 dot11 5ghz txpower 1〜8`・`… txpower auto` | 出力レベル（1 がいちばん強い、1 つごとに 3 dB 弱く）・自動に戻す |
| `ap name AP名 dot11 5ghz shutdown`・`ap name AP名 no dot11 5ghz shutdown` | 電波を止める・出す |
| `ap name AP名 reset` | AP を再起動する（登録し直す） |
| `wireless client mac-address MAC deauthenticate` | 端末をいったん切る（端末はすぐつなぎ直す） |

#### WLC の show コマンド

| コマンド | 見るところ |
| --- | --- |
| `show ap summary` | 登録している AP（名前・機種・Ethernet MAC・Radio MAC・国・IP・State・Location） |
| `show ap tag summary`・`show ap name AP名 tag info` | AP のタグ。Tag Source が Default ならタグを付けていない。Misconfigured が Yes ならないタグを付けている |
| `show ap name AP名 config general` | AP の詳細（AP Mode：Local／FlexConnect、タグ、Flex プロファイル、primary の WLC、アップタイム） |
| `show ap cdp neighbors` | AP がつながっているスイッチとポート |
| `show wlan summary`・`show wlan name プロファイル名` | WLAN の一覧（Status・Security）と詳細 |
| `show wireless profile policy summary`・`… detailed 名前` | ポリシープロファイル（Status・VLAN・Central Switching・AAA Override） |
| `show wireless tag policy summary`・`show wireless tag policy detailed 名前`・`show wireless tag site detailed 名前`・`show wireless profile flex detailed 名前` | タグと Flex プロファイルの中身 |
| `show wireless client summary`・`show wireless client mac-address MAC detail` | 端末の一覧（AP・WLAN・State：Run／IP Learn・Method）と詳細（Username・VLAN・RSSI・SNR・Move Count・FlexConnect Data Switching） |
| `show ap dot11 5ghz summary`・`show ap dot11 24ghz summary` | 電波の状態・出力（*1/8 の * は自動）・チャネル（(36)* の * は RRM が決めた） |
| `show ap auto-rf dot11 5ghz` | チャネル使用率（Load Profile）・つながっている端末の RSSI・近くの AP（どのチャネルで何 dBm 聞こえるか）・おすすめのチャネル |
| `show wireless stats ap join summary` | WLC まで来たが登録できなかった AP（国コード・CAPWAP データ） |
| `show wireless country configured`・`show wireless interface summary` | 国コード・管理インターフェース |
| `show logging` | AP の登録と外れ（%CAPWAPAC_SMGR_TRACE_MESSAGE-5-AP_JOIN_DISJOIN … Joined／Disjoined）、802.1X の失敗（%DOT1X-5-FAIL … Cred Fail） |

#### AP のコンソール

| コマンド | 意味・使い方 |
| --- | --- |
| `show ip interface brief`・`show dhcp lease` | AP のアドレス（wired0）。169.254 なら DHCP が取れていない。option 43 を受け取ったか |
| `show capwap client rcb` | 登録先の WLC（MwarName・MwarApMgrIp）、モード、OperationState（UP／DOWN／STANDALONE） |
| `show capwap ip config` | 固定の IP と primary の WLC、DHCP で教わった WLC |
| `capwap ap primary-base WLC名 IP`（enable のあと） | 登録する WLC を固定で決める（いちばん優先） |
| `capwap ap hostname 名前`・`capwap ap ip IP マスク GW`・`capwap ap ip dhcp` | AP の名前・固定の IP・DHCP に戻す |
| `clear capwap ap private-config`・`reload` | AP の個別の設定を消す・再起動 |
| `ping IP`・`show logging`・`show controllers dot11Radio 1` | WLC への疎通、CAPWAP の状態の変化、5 GHz の電波（slot 0 は 2.4 GHz） |

#### 端末（ノート PC）

| コマンド | 意味・使い方 |
| --- | --- |
| `netsh wlan show networks`・`netsh wlan show networks mode=bssid` | 見えるネットワーク（認証の種類・暗号化）。mode=bssid で AP ごとの電波（%）・帯域・チャネル |
| `netsh wlan show interfaces` | いまの接続（State・SSID・BSSID・帯域・チャネル・認証・受信速度・Signal） |
| `netsh wlan show profiles`・`netsh wlan connect name=SSID`・`netsh wlan disconnect` | 保存した接続（プロファイル）・つなぐ・切る。プロファイルは Wi-Fi の欄で最初につないだときにできる |
| `netsh wlan set profileparameter name=SSID keyMaterial=キー`・`netsh wlan delete profile name=SSID` | 保存したキーを変える・プロファイルを消す |
| `ipconfig`・`ipconfig /renew` | アドレス（Wireless0）。つながってもアドレスが取れないときは VLAN と DHCP を見る |

#### 無線の障害対応の調べ方

1. 端末で分ける：SSID が見えない（電波・AP・WLAN）／見えるがつながらない（キー・802.1X）／つながるがアドレスが取れない（VLAN・DHCP）／遅い（電波・干渉）
2. SSID が見えない：show ap summary に AP がいるか → いなければ AP の画面の理由（アドレス・WLC が見つからない・CAPWAP が届かない・国コード）。いれば show wlan summary と show wireless profile policy summary（どちらも有効か）、show ap tag summary（その WLAN を入れたポリシータグが付いているか）
3. 802.1X でつながらない：ISE の RADIUS Live Logs（記録がなければ WLC から届いていないか、11007 未登録・11036 鍵違い。22040 はパスワード違い）。WLC の show logging の %DOT1X-5-FAIL
4. アドレスが取れない（State が IP Learn）：show wireless client mac-address … detail の VLAN → ローカルモードなら WLC にその VLAN があり上のトランクで通っているか、FlexConnect なら AP のスイッチのポートのトランクで通っているか → その VLAN の DHCP
5. 遅い・切れる：show ap dot11 5ghz summary（同じチャネル・出力）、show ap auto-rf dot11 5ghz（使用率・近くの AP）、端末の RSSI（-72 dBm より弱いと遅い、-80 より弱いと切れる）
