## F5 BIG-IP（LTM、TMOS 17.1）

パレットの「FW / LB」の BIG-IP は、BIG-IP i5800（ポート 1.1〜1.4）です。VLAN にポートを入れ、Self IP（BIG-IP 自身のアドレス）を付け、仮想サーバー（VIP）で受けた通信をプールのメンバーに振り分けます。選ぶと「BIG-IP の画面（Configuration Utility）」、ダブルクリックでコンソール（root の bash）。tmsh と打つと tmsh に入り（quit で戻る）、bash から tmsh show ltm pool のように 1 行でも流せます。

| 機器 | 開く画面 | 役割 |
| --- | --- | --- |
| BIG-IP（i5800） | ダブルクリックでコンソール（[root@bigip1:Active:Standalone] config #）。tmsh で root@(bigip1)(cfg-sync Standalone)(Active)(/Common)(tmos)#。選ぶと Configuration Utility | 仮想サーバー・プール・ヘルスモニター・SNAT・SSL オフロード・パーシステンス・iRule、2 台での冗長化（Active-Standby・ConfigSync） |

### tmsh：ネットワーク

| コマンド | 意味・使い方 |
| --- | --- |
| `create net vlan 名前 interfaces add { 1.1 { untagged } }` | VLAN にポートを入れる（tag N でタグの番号） |
| `create net self 名前 address IP/長さ vlan VLAN allow-service none\|default\|all traffic-group traffic-group-local-only\|traffic-group-1` | Self IP。allow-service は Port Lockdown。traffic-group-1 にすると Floating（Active の機器だけが持つ） |
| `create net route 名前 network default gw IP` | ルート（network は default か 10.0.0.0/8 のように） |
| `list net self`・`show net self`・`show net vlan`・`show net route`・`show net interface` | 設定と状態 |

### tmsh：LTM（負荷分散）

| コマンド | 意味・使い方 |
| --- | --- |
| `create ltm monitor http 名前 defaults-from http send "GET /health.html HTTP/1.1\r\nHost: …\r\n\r\n" recv "200 OK" interval 5 timeout 16` | HTTP のヘルスモニター。recv が応答にあれば up（空なら応答があれば up）。種類は http・https・tcp・icmp・gateway-icmp |
| `create ltm pool 名前 members add { IP:ポート IP:ポート } monitor モニター load-balancing-mode round-robin` | プール。振り分けは round-robin・least-connections-member・ratio-member |
| `modify ltm pool 名前 members add\|delete { IP:ポート }`・`members modify { IP:ポート { session user-disabled } }` | メンバーを足す・外す・無効にする（state user-down で強制オフライン） |
| `create ltm virtual 名前 destination IP:ポート ip-protocol tcp profiles add { http } pool プール source-address-translation { type automap }` | 仮想サーバー。SNAT は automap・none・snat pool SNAT プール |
| `modify ltm virtual 名前 persist replace-all-with { cookie }`・`rules { _sys_https_redirect }`・`disabled`・`enabled` | パーシステンス（cookie・source_addr）、iRule、無効・有効 |
| `create ltm profile http 名前 defaults-from http insert-xforwarded-for enabled` | X-Forwarded-For を入れる HTTP プロファイル |
| `create ltm profile client-ssl 名前 defaults-from clientssl cert-key-chain replace-all-with { 名前 { cert 証明書 key 鍵 } }` | SSL オフロード（仮想サーバーには { 名前 { context clientside } } で付ける） |
| `create ltm rule 名前 when HTTP_REQUEST { … }` | iRule（HTTP::redirect・HTTP::respond・pool の切り替えの形を解釈） |
| `create ltm snatpool 名前 members add { IP }` | SNAT プール |
| `show ltm virtual [名前]`・`show ltm pool [名前] members`・`show ltm node` | 状態（Availability：available・offline・unknown、Reason、Monitor Status） |
| `list ltm virtual\|pool\|monitor\|profile\|rule [名前]`・`show running-config` | 設定 |
| `show sys connection`・`show ltm persistence persist-records` | 接続（利用者側とサーバー側の組）・パーシステンスの記録 |
| `create sys crypto key 名前 gen-certificate common-name CN subject-alternative-name "DNS:…" lifetime 365` | 鍵と自己署名の証明書（取り込みは画面の Certificate Management に PEM を貼る） |
| `save sys config` | 保存（しないと再起動で消える。画面の変更はすぐ保存） |

### tmsh：冗長化（デバイスの信頼・デバイスグループ・同期）

| コマンド | 意味・使い方 |
| --- | --- |
| `modify cm device 自分の名前 configsync-ip IP unicast-address { { ip IP } }` | ConfigSync と Network Failover に使う自分の Self IP |
| `modify cm trust-domain Root ca-devices add { 相手の IP } name 相手の名前 username admin password パスワード` | 相手を信頼する（相手の Self IP に HTTPS で問い合わせる） |
| `create cm device-group 名前 devices add { 名前1 名前2 } type sync-failover network-failover enabled` | デバイスグループ（auto-sync enabled で変更のたびに同期） |
| `run cm config-sync to-group グループ` | この機器の設定をグループに同期（変更した機器から） |
| `run sys failover standby` | この機器を Standby に（もう 1 台が Active） |
| `show cm sync-status`・`show cm failover-status`・`show sys failover` | 同期の状態（In Sync・Changes Pending・Awaiting Initial Sync）、Active／Standby |

### bash

| コマンド | 意味・使い方 |
| --- | --- |
| `tmsh`・`tmsh show ltm virtual` | tmsh に入る・1 行だけ流す |
| `tail -n 20 /var/log/ltm`・`grep 01070638 /var/log/ltm` | LTM のログ。01070638:5 … monitor status down／up（last error に理由）、01010028:3 No members available for pool、01010221:3 … now has available members |
| `ping IP`・`curl http://IP/` | BIG-IP から疎通・HTTP（送信元は出ていく VLAN の Self IP） |

### BIG-IP の調べ方

1. 利用者の端末で分ける：タイムアウト（VIP に届かない：ARP・ルート・Standby）／Connection refused（その仮想サーバーがない・無効）／Connection reset by peer（受けたがメンバーに渡せない：メンバー全滅・サーバーの戻りが来ない）
2. show ltm virtual・show ltm pool … members の Availability と Reason。モニターで落ちているなら /var/log/ltm の last error（Unable to connect＝届かない、Response Code＝応答はあるが Receive String がない）
3. メンバーは緑なのに RST：サーバーの戻りが BIG-IP を通るか（SNAT・サーバーのゲートウェイ）。show sys connection に出るか
4. 冗長化：show sys failover（どちらが Active）、show cm sync-status（Changes Pending ならどちらの変更か）。VLAN と Floating でない Self IP は機器ごと

## Palo Alto Networks（PA-VM、PAN-OS 11.1）

パレットの「FW / LB」の Palo Alto は PA-VM（ethernet1/1〜1/8）です。インターフェースをゾーンに入れ、ゾーンの向きでセキュリティポリシーを書きます。設定は候補（candidate）に入り、commit でコミット済み（running）になって動きます。選ぶと「Palo Alto の画面（Web UI）」、ダブルクリックでコンソール（admin@PA1>）。

| 機器 | 開く画面 | 役割 |
| --- | --- | --- |
| Palo Alto（PA-VM） | ダブルクリックでコンソール（運用モード admin@PA1>、configure で設定モード admin@PA1#）。選ぶと Web UI（Commit ボタン付き） | L3 インターフェース・ゾーン・仮想ルーター、セキュリティポリシー（App-ID）、NAT、トラフィックログ |

### 設定モード（configure）

| コマンド | 意味・使い方 |
| --- | --- |
| `set network interface ethernet ethernet1/1 layer3 ip 203.0.113.2/28` | L3 インターフェースの IP |
| `set network interface ethernet ethernet1/2 layer3 interface-management-profile allow-ping`・`set network profiles interface-management-profile allow-ping ping yes` | 自分のアドレスへの ping などを許可する管理プロファイル |
| `set zone trust network layer3 ethernet1/2` | ゾーンにインターフェースを入れる |
| `set network virtual-router default interface [ ethernet1/1 ethernet1/2 ]`・`… routing-table ip static-route 名前 destination 0.0.0.0/0 nexthop ip-address IP` | 仮想ルーターとスタティックルート |
| `set address 名前 ip-netmask IP/長さ`・`set service 名前 protocol tcp port 8080` | アドレス・サービスのオブジェクト |
| `set rulebase security rules 名前 from ゾーン to ゾーン source … destination … application [ web-browsing ssl ] service application-default action allow\|deny\|drop` | セキュリティポリシー（[ ] で複数） |
| `set rulebase nat rules 名前 from ゾーン to ゾーン source … destination … service any source-translation dynamic-ip-and-port interface-address interface ethernet1/1` | 送信元 NAT（外側のインターフェースのアドレスに） |
| `set rulebase nat rules 名前 from untrust to untrust destination 公開アドレス service service-http destination-translation translated-address サーバー` | 宛先 NAT（to は変換前の宛先のゾーン） |
| `move rulebase security rules 名前 top\|bottom\|before 名前\|after 名前`・`delete …`・`rename …` | 順番を変える・消す・名前を変える |
| `show`・`show rulebase security` | 候補の設定を見る |
| `commit`・`revert` | コミット（Configuration committed successfully）・候補をコミット済みに戻す |

### 運用モード

| コマンド | 見るところ |
| --- | --- |
| `show interface all`・`show interface ethernet1/1` | ゾーン・仮想ルーター・アドレス・リンク |
| `show routing route` | ルーティングテーブル（C 直結・S スタティック） |
| `show running security-policy`・`show running nat-policy` | コミット済みのルール（index＝上からの番号） |
| `show session all`・`show session info` | セッション（Src/Zone と NAT 後の（translated IP）、Dst/Zone、App） |
| `show log traffic`・`show log traffic rule equal 名前` | トラフィックログ（時刻・App・From／To・送信元／宛先・Rule・Action）。interzone-default は既定で記録しない |
| `test security-policy-match from Z to Z source IP destination IP protocol 6 destination-port 80 [application web-browsing]` | どのルールに一致するか（宛先は変換前のアドレス） |
| `test nat-policy-match from Z to Z source IP destination IP protocol 6 destination-port 80` | どの NAT ルールに一致するか |
| `ping source IP host IP`・`show system info`・`show jobs all` | PA1 からの疎通・機種とバージョン・コミットの記録 |

### Palo Alto の調べ方

1. 動いているのはコミット済みの設定。画面に「コミットしていない変更があります」と出ていないか、show running … で確かめる
2. show log traffic：その通信が出ていれば、Rule と Action を見る。出ていなければ、どのルールにも一致せず interzone-default（ログなし）の可能性 → test security-policy-match
3. 許可されているのに届かない：show session all で NAT されたか（送信元 NAT がないと戻りが来ない）、宛先 NAT の変換先
4. 宛先 NAT：NAT ルールは変換前で一致（to は変換前の宛先のゾーン）、セキュリティポリシーは宛先が変換前のアドレス・宛先ゾーンが変換後のゾーン
5. ルールは上から順。広い deny が上にあると、下の allow に届かない
