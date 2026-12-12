「お題集（無線 LAN 編）」のお題 179〜183 を、WLC の画面（9800 の Web UI と同じ設定ができる「ワイヤレス」の欄）・AP の画面・端末の Wi-Fi の画面を中心に進める手順です。スイッチとルーターはコンソール（コマンド）です。パラシ（パラメータシート）のどのシートの値を、どこに入れるかを、作る順に並べました。

### 画面の使い方

- WLC の画面：キャンバスで WLC1 を選ぶと、右の機器の画面に「ワイヤレス」の欄が出ます。全般（管理インターフェース・国コード）、AP（一覧とタグ）、クライアント、WLAN、ポリシープロファイル、ポリシータグ、サイトタグ・Flex プロファイルの順。実機の Web UI の場所（Configuration › Tags & Profiles › WLANs など）を見出しに書いてあります
- AP の画面：AP を選ぶと、状態（Registered か、見つからない理由）、見つけた WLC、タグ、出している SSID、電波（チャネル・出力・使用率）、WLC の指定（primary-base）が出ます。電波は登録中だけ変えられます（WLC の ap name … dot11 と同じ）
- 端末の画面：ノート PC を選ぶと「Wi-Fi」の欄に、見えるネットワーク（電波の強さ・セキュリティ）が並びます。「接続…」でキー（PSK）か、ユーザー名とパスワード（802.1X）を入れます。つながると、AP・電波（dBm）・速度・VLAN・IP が出ます
- キャンバス：AP のまわりの点線の円は電波の範囲（5 GHz で -72 dBm まで）、右上の ch36 などはチャネル。端末から AP への点線は、つながっている先（緑＝アドレスあり、黄＝アドレスを取得中）。端末をドラッグすると、電波の強い AP に乗り換えます
- コンソール：WLC1・スイッチ・ルーターはダブルクリック（パスワードなし）。AP は Cisco／Cisco、enable も Cisco。端末は netsh wlan と ipconfig
- 画面で変えた設定は WLC1 の running-config にも出ます（show running-config | section wlan など）。途中でコマンドに替えても構いません
- パラシの「区分」は、テンプレートを開いた直後と比べて 新規・変更・既存（参考）です

| お題 | パラシ（フォルダ） | おもに使う画面 |
| --- | --- | --- |
| 179 | お題179\_無線LANの基本 | スイッチのコンソール、WLC の画面（全般・WLAN・ポリシー・タグ・AP）、端末の Wi-Fi |
| 180 | お題180\_社員とゲストのSSID | CORE のコンソール（VLAN・DHCP・ACL）、WLC の画面（WLAN・ポリシー・ポリシータグ） |
| 181 | お題181\_802.1XとISE | WLC のコンソール（AAA）、ISE1 の画面、WLC の画面、端末の Wi-Fi |
| 182 | お題182\_拠点のFlexConnect | BR-SW のコンソール、WLC の画面（サイトタグ・Flex プロファイル・ポリシー・AP のタグ） |
| 183 | お題183\_電波の設計とローミング | WLC のコンソール（show・ap name）、AP の画面（電波）、キャンバス |

## お題 179 無線 LAN の基本

対象のパラシ：「お題179\_無線LANの基本\_無線LAN」（インターフェース・DHCP・WLC\_全般・WLC\_WLAN・WLC\_ポリシー・WLC\_タグ・AP・端末）。

### 作業の順番

1. **AP のポート**（インターフェース）
    - ACC-1F のコンソールで interface range Gi1/0/1 - 2 → switchport access vlan 11・spanning-tree portfast
2. **option 43**（DHCP）
    - CORE のコンソールで ip dhcp pool AP-POOL → option 43 hex f104.0ab3.0a05
    - 10 秒ほどで AP の画面の IP アドレスが 10.179.11.x に。「見つけた WLC」に 10.179.10.5（DHCP option 43）
3. **管理インターフェース**（WLC\_全般）
    - WLC の画面 › 全般：管理インターフェースで Vlan10 を選ぶ（wireless management interface Vlan10）
    - AP の画面の状態が Registered。WLC の画面 › AP に 2 台
    - AP の名前：WLC のコンソールで ap name AP00A2.EE7B.48C5 name AP-1F-01（AP のコンソールの capwap ap hostname でも）
4. **WLAN**（WLC\_WLAN）
    - WLC の画面 › WLAN：プロファイル名 STAFF・ID 1・SSID MINATO-STAFF・WPA2-Personal・PSK Minato#Staff179 →「追加（有効で作る）」
5. **ポリシープロファイル**（WLC\_ポリシー）
    - WLC の画面 › ポリシープロファイル：名前 PP-STAFF・VLAN 20・中央スイッチング →「追加」
6. **ポリシータグと AP のタグ**（WLC\_タグ・AP）
    - WLC の画面 › ポリシータグ：PT-HQ を追加 → STAFF → PP-STAFF を「WLAN を入れる」
    - WLC の画面 › AP：AP-1F-01・02 のポリシータグを PT-HQ に（ap <MAC> の policy-tag と同じ）
    - AP の画面の「出している SSID」に MINATO-STAFF（VLAN 20）
7. **端末**（端末）
    - NOTE1 の Wi-Fi：MINATO-STAFF の「接続…」→ キー → 接続。キャンバスに NOTE1 から AP への点線、Wi-Fi の欄に 10.179.20.x
    - NOTE1 のコマンドプロンプトで ping 10.179.100.10。WLC の画面 › クライアントに 2 台（Run）

## お題 180 社員とゲストの SSID

対象のパラシ：「お題180\_社員とゲストのSSID\_無線LAN」（VLAN・インターフェース・DHCP・ACL・ルート・WLC\_WLAN・WLC\_ポリシー・WLC\_タグ・端末）。

### 作業の順番

1. **ゲストの VLAN と DHCP・ACL**（VLAN・インターフェース・DHCP・ACL・ルート）
    - CORE のコンソール：vlan 30、ip access-list extended GUEST-IN、interface Vlan30（ip address・ip access-group GUEST-IN in）、ip dhcp pool GUEST-POOL、Gi1/0/1 に switchport trunk allowed vlan add 30
2. **WLC の VLAN**（VLAN・インターフェース）
    - WLC のコンソール：vlan 30（name GUEST）、Te0/0/0 に allowed vlan add 30（VLAN とトランクは画面にはありません）
3. **WLAN とポリシー**（WLC\_WLAN・WLC\_ポリシー・WLC\_タグ）
    - WLC の画面 › WLAN：GUEST・ID 2・MINATO-GUEST・オープン →「追加」
    - WLC の画面 › ポリシープロファイル：PP-GUEST・VLAN 30 →「追加」
    - WLC の画面 › ポリシータグ：PT-HQ に GUEST → PP-GUEST を「WLAN を入れる」（AP のタグはそのまま）
4. **確かめる**
    - GUEST1 の Wi-Fi：MINATO-GUEST の「接続」（キーなし）→ 10.180.30.x
    - GUEST1 から ping 198.51.100.10（届く）・ping 10.180.100.10（届かない）、NOTE1 からはどちらも届く

## お題 181 802.1X と ISE

対象のパラシ：「お題181\_802.1XとISE\_無線LAN」（WLC\_全般の AAA・ISE・VLAN・WLC\_WLAN・WLC\_ポリシー・WLC\_タグ・端末）。

### 作業の順番

1. **RADIUS と認証リスト**（WLC\_全般）
    - WLC のコンソール：aaa new-model → radius server ISE1（address ipv4・key）→ aaa group server radius ISE-GRP → aaa authentication dot1x WLAN-DOT1X group ISE-GRP（AAA は画面にはありません）
2. **ISE**（ISE）
    - ISE1 をダブルクリック → admin／Minato#Ise181
    - Administration › Network Resources › Network Devices：WLC1・10.181.10.5・共有シークレット Minato#Rad181
    - Administration › Identity Management：ユーザー sales01（SALES）・dev01（DEV）
    - Policy › Policy Elements › Results › Authorization Profiles：WL-SALES（VLAN SALES）・WL-DEV（VLAN DEV）
    - Policy › Policy Sets › Default › Authorization Policy：ルール WL-SALES（グループ SALES → WL-SALES）・WL-DEV（DEV → WL-DEV）
3. **WLC の VLAN**（VLAN）
    - WLC のコンソール：vlan 40（name SALES）・vlan 50（name DEV）
4. **WLAN とポリシー**（WLC\_WLAN・WLC\_ポリシー・WLC\_タグ）
    - WLC の画面 › WLAN：CORP・ID 3・MINATO-CORP・WPA2-Enterprise・認証リスト WLAN-DOT1X →「追加」
    - WLC の画面 › ポリシープロファイル：PP-CORP・VLAN 40・AAA Override にチェック →「追加」
    - WLC の画面 › ポリシータグ：PT-HQ に CORP → PP-CORP
5. **確かめる**（端末）
    - SALES1 の Wi-Fi：MINATO-CORP の「接続…」→ sales01／Minato#Sales1 → 10.181.40.x。DEV1 は dev01 → 10.181.50.x
    - ISE1 › Operations › RADIUS › Live Logs に Pass（認可プロファイル WL-SALES・WL-DEV）
    - DEV1 でパスワードを間違える → Wi-Fi の欄に「ユーザー名かパスワードが違います」、Live Logs に Fail（22040）

## お題 182 拠点の FlexConnect

対象のパラシ：「お題182\_拠点のFlexConnect\_無線LAN」（インターフェース・DHCP・WLC\_ポリシー・WLC\_タグ・AP・端末）。

### 作業の順番

1. **AP のポート**（インターフェース）
    - BR-SW のコンソール：interface range Fa0/1 - 2 → switchport mode trunk・native vlan 110・allowed vlan 110,120
    - 10 秒ほどで AP の画面が Registered（まだローカルモード）
2. **Flex プロファイルとサイトタグ**（WLC\_タグ）
    - WLC の画面 › サイトタグ・Flex プロファイル：Flex プロファイル FP-BRANCH を追加 → ネイティブ VLAN 110、VLAN 名 BR-STAFF・ID 120 を「足す」
    - サイトタグ ST-BRANCH を追加 →「Local」のチェックを外す、Flex プロファイルで FP-BRANCH を選ぶ
3. **ポリシープロファイルとポリシータグ**（WLC\_ポリシー・WLC\_タグ）
    - WLC の画面 › ポリシープロファイル：PP-BR-STAFF・VLAN BR-STAFF・中央スイッチングのチェックを外す →「追加」
    - WLC の画面 › ポリシータグ：PT-BRANCH を追加 → STAFF → PP-BR-STAFF
4. **AP のタグ**（AP）
    - WLC の画面 › AP：AP-BR-01・02 のポリシータグ PT-BRANCH、サイトタグ ST-BRANCH
    - AP の画面：登録先が「FlexConnect モード」、出している SSID が「MINATO-STAFF（WPA2-Personal・VLAN BR-STAFF・ローカル）」
5. **確かめる**（端末）
    - NOTE-BR1・2 の Wi-Fi で MINATO-STAFF → 10.182.120.x。ping 10.182.120.50、tracert 10.182.100.10 の最初が 10.182.120.1

## お題 183 電波の設計とローミング

対象のパラシ：「お題183\_電波の設計とローミング\_無線LAN」（AP）。

### 作業の順番

1. **いまの電波を見る**
    - キャンバス：3 台とも右上が ch36、円が大きく重なっている
    - AP の画面 › 電波：使用率が 50% を超えている。NOTE2 の Wi-Fi の欄の「速度」が遅い
    - WLC のコンソール：show ap dot11 5ghz summary・show ap auto-rf dot11 5ghz
2. **チャネルと出力**（AP）
    - AP の画面 › 電波：5 GHz のチャネル（AP-2F-01 は ch36、02 は ch44、03 は ch52）と出力 2、2.4 GHz のチャネル（1・6・11）と出力 3 を選ぶ
    - キャンバスの円が小さくなり、右上のチャネルが変わる
3. **設置場所**（AP）
    - WLC のコンソール：ap name AP-2F-01 location 2F-West（02 は 2F-Center、03 は 2F-East）
4. **確かめる**
    - AP の画面の使用率が下がる。NOTE2 から ping 10.183.100.10（落ちない）
    - キャンバスで NOTE1 を AP-2F-03 の下までドラッグ → 点線が AP-2F-03 に移る。Wi-Fi の欄の AP が AP-2F-03、IP は同じ
    - WLC のコンソール：show wireless client mac-address 8c8d.28f1.9755 detail（AP Name・Move Count）
