「お題集（BIG-IP と Palo Alto 編）」のお題 187〜191 を、BIG-IP の画面（Configuration Utility）と Palo Alto の画面（Web UI）で進める手順です。スイッチ・ルーター・サーバーはコンソール（コマンド）です。パラシ（パラメータシート）のどのシートの値を、どこに入れるかを、作る順に並べました。

### 画面の使い方

- BIG-IP の画面：キャンバスで BIGIP1 を選ぶと、右の機器の画面に「BIG-IP の画面（Configuration Utility）」が出ます。いちばん上に Active／Standby と同期の状態（Standalone・In Sync・Changes Pending）、Network Map（仮想サーバー・プール・メンバーの状態）、Virtual Servers、Pools、Monitors、Profiles・iRules・SNAT Pool、Network（VLAN・Self IP・ルート）、Certificate Management、Device Management（冗長化）、ログ（/var/log/ltm）の順。見出しは実機の画面の場所です
- 状態の印：●緑＝available（モニターで up）、◆赤＝offline（down）、■青＝unknown（モニターなし・確認中）、●黒＝disabled。メンバーはモニターの間隔（5 秒）ごとに変わります
- BIG-IP の画面での変更は、すぐ保存されます（tmsh の save sys config と同じ）。中では tmsh の 1 行に直して流しているので、エラーの文は tmsh と同じです
- Palo Alto の画面：PA1 を選ぶと「Palo Alto の画面（Web UI）」が出ます。Network › Interfaces、Zones・Virtual Routers・Interface Mgmt、Objects、Policies › Security、Policies › NAT、Monitor › Traffic の順。変えたものは候補の設定に入り、上の［Commit］で動きます（「コミットしていない変更があります」と出ている間は、前の設定で動いています）。［変更を取り消す］で候補をコミット済みに戻せます
- セキュリティポリシーの表の ↑↓ で順番を変えます（上から順に見て最初に一致したルールで決まる）。いちばん下の intrazone-default・interzone-default は最初からある既定のルールです
- コンソール：BIG-IP はダブルクリックで bash（root）。tmsh と打つと tmsh に入ります（quit で bash に戻る）。Palo Alto は運用モード（admin@PA1>）、configure で設定モード（#）。スイッチ・ルーター・サーバーはパスワードなし
- 画面の「インスペクト」で、show のコマンドの結果を表で見られます（BIG-IP は tmsh show ltm virtual など、Palo Alto は show session all など）
- パラシの「区分」は、テンプレートを開いた直後と比べて 新規・変更・既存（参考）です

| お題 | パラシ（フォルダ） | おもに使う画面 |
| --- | --- | --- |
| 187 | お題187\_BIG-IPの基本 | BIG-IP の画面（Network・Monitors・Pools・Virtual Servers） |
| 188 | お題188\_HTTPSとパーシステンス | BIG-IP の画面（Certificate Management・Profiles・Virtual Servers）、Web サーバーのコンソール |
| 189 | お題189\_PaloAltoの基本 | Palo Alto の画面（Interfaces・Zones・Virtual Routers・Security・NAT・Commit） |
| 190 | お題190\_PaloAltoでDMZを公開 | Palo Alto の画面（Interfaces・Objects・NAT・Security・Monitor） |
| 191 | お題191\_BIG-IPの冗長化とPaloAlto | BIG-IP の画面（Network・Device Management・LTM・同期）、Palo Alto の画面（Objects・NAT・Security） |

## お題 187 BIG-IP の基本

対象のパラシ：「お題187\_BIG-IPの基本\_BIG-IPとPaloAlto」（BIGIP\_ネットワーク・BIGIP\_LTM）。

### 作業の順番

1. **VLAN**（BIGIP\_ネットワーク）
    - BIG-IP の画面 › Network › VLANs・Self IPs・Routes：名前 external・インターフェース 1.1 →「作成（untagged）」。internal（1.2）も
2. **Self IP**（BIGIP\_ネットワーク）
    - 同じ欄の Self IP：アドレス 10.187.30.5・/24・VLAN external・Port Lockdown「Allow None」・traffic-group-local-only →「作成」
    - 10.187.20.5・/24・internal・「Allow Default」も
3. **ルート**（BIGIP\_ネットワーク）
    - ルート：名前 default・宛先 default・ゲートウェイ 10.187.30.1 →「作成」
    - 確認：コンソールで ping 10.187.20.11
4. **ヘルスモニター**（BIGIP\_LTM のモニター）
    - Local Traffic › Monitors：名前 mon_web・Type HTTP・Send String・Receive String（パラシの値をそのまま。\r\n も文字どおり）→「作成・保存」
5. **プール**（BIGIP\_LTM のプール）
    - Local Traffic › Pools：プール名 pool_web・モニター mon_web・Round Robin・メンバー「10.187.20.11:80, 10.187.20.12:80」→「プールを作る」
    - 5〜10 秒でメンバーが ●緑（Monitor Status up）。ログの欄に monitor status up
6. **仮想サーバー**（BIGIP\_LTM の仮想サーバー）
    - Local Traffic › Virtual Servers：名前 vs_web・宛先 10.187.30.100・ポート 80・HTTP プロファイル http・SSL なし・プール pool_web・SNAT Auto Map・パーシステンスなし・iRule なし →「作成・保存」
    - Network Map で vs_web → pool_web → メンバー 2 台が ●緑
7. **確かめる**
    - CL1 のコンソールで curl http://www.minato.local/ を何度か（WEB1・WEB2 が交互）
    - BIGIP1 のコンソールで tmsh show sys connection（利用者 → VIP → Self IP → メンバー）

## お題 188 HTTPS とパーシステンス

対象のパラシ：「お題188\_HTTPSとパーシステンス\_BIG-IPとPaloAlto」（BIGIP\_証明書・BIGIP\_LTM・サーバー）。

### 作業の順番

1. **証明書と鍵**（BIGIP\_証明書）
    - BIG-IP の画面 › System › Certificate Management：名前 www・Common Name www.minato.local・SAN DNS:www.minato.local・日数 365 →「自己署名で作る」
    - 社内 CA などの証明書を使うときは、下の「取り込む」に PEM を貼る
2. **プロファイル**（BIGIP\_LTM のプロファイル）
    - Local Traffic › Profiles：HTTP プロファイル 名前 http_xff・Insert X-Forwarded-For にチェック →「作成・保存」
    - SSL（クライアント側）プロファイル：名前 cs_www・証明書 www →「作成・保存」
3. **HTTPS の仮想サーバー**（BIGIP\_LTM の仮想サーバー）
    - Virtual Servers：名前 vs_web_https・宛先 10.188.30.100・ポート 443・HTTP http_xff・SSL cs_www・プール pool_web・SNAT Auto Map・パーシステンス cookie →「作成・保存」
    - CL1：curl -k -i https://www.minato.local/（200 と Set-Cookie）
4. **HTTP から HTTPS へ**（BIGIP\_LTM の仮想サーバー）
    - vs_web の「編集」→ iRule を _sys_https_redirect に →「作成・保存」（同じ名前なので変更になる）
    - CL1：curl -I http://www.minato.local/（302、Location: https://…）
5. **サーバーのログ**（サーバー）
    - WEB1・WEB2 のコンソールで sed -i 's/LogFormat "%h /LogFormat "%{X-Forwarded-For}i /' /etc/httpd/conf/httpd.conf → systemctl reload httpd
6. **確かめる**
    - CL1：Set-Cookie の値を curl -k -b '…' で付けて何度か（同じサーバー）
    - WEB1：tail /var/log/httpd/access_log の先頭が 10.188.10.21

## お題 189 Palo Alto の基本

対象のパラシ：「お題189\_PaloAltoの基本\_BIG-IPとPaloAlto」（PA\_インターフェース・PA\_セキュリティ・PA\_NAT）。

### 作業の順番

1. **管理プロファイルとゾーン**（PA\_インターフェース）
    - Palo Alto の画面 › Network › Zones・Virtual Routers・Interface Mgmt：インターフェース管理プロファイル 名前 allow-ping・ping にチェック →「作成」
    - ゾーン untrust・trust を「ゾーンを作る」
2. **インターフェース**（PA\_インターフェース）
    - Network › Interfaces：ethernet1/1・IP 203.0.113.2/28・ゾーン untrust・仮想ルーター default →「保存（Layer3）」
    - ethernet1/2・10.189.10.1/24・trust・default・管理プロファイル allow-ping
3. **デフォルトルート**（PA\_インターフェースの仮想ルーター）
    - 仮想ルーター default のスタティックルート：名前 default-route・宛先 0.0.0.0/0・ネクストホップ 203.0.113.1 →「追加」
    - ［Commit］→ CL1：ping 10.189.10.1
4. **セキュリティポリシー**（PA\_セキュリティ）
    - Policies › Security：ルール名 allow-out・送信元ゾーン trust・送信元 10.189.10.0/24・宛先ゾーン untrust・宛先 any・アプリ「web-browsing, ssl, dns, ping」・サービス application-default・allow →「追加」→［Commit］
5. **送信元 NAT**（PA\_NAT）
    - Policies › NAT：ルール名 snat-out・送信元ゾーン trust・宛先ゾーン untrust・送信元 10.189.10.0/24・宛先 any・サービス any・送信元変換「ethernet1/1 のアドレス」→「追加」→［Commit］
6. **確かめる**
    - CL1：curl http://198.51.100.10/。Monitor › Logs › Traffic（allow-out・NAT 送信元 203.0.113.2）
    - CLI：show session all・test security-policy-match（ssh は interzone-default）

## お題 190 Palo Alto で DMZ を公開

対象のパラシ：「お題190\_PaloAltoでDMZを公開\_BIG-IPとPaloAlto」（PA\_インターフェース・PA\_オブジェクト・PA\_NAT・PA\_セキュリティ）。

### 作業の順番

1. **DMZ のインターフェース**（PA\_インターフェース）
    - ゾーン dmz を作る → Network › Interfaces：ethernet1/3・10.190.20.1/24・dmz・default・allow-ping →［Commit］
    - DMZ-WEB：ping 10.190.20.1
2. **アドレス**（PA\_オブジェクト）
    - Objects › Addresses：web-public 203.0.113.10/32・web-dmz 10.190.20.10/32
3. **宛先 NAT**（PA\_NAT）
    - Policies › NAT：dnat-web・送信元ゾーン untrust・宛先ゾーン untrust（変換前の宛先のゾーン）・宛先 web-public・サービス service-http・宛先変換 web-dmz →「追加」
4. **セキュリティポリシー**（PA\_セキュリティ、表の順に）
    - allow-web-in：untrust → dmz・宛先 web-public（変換前）・アプリ web-browsing・allow
    - allow-admin-ssh：trust → dmz・送信元 10.190.10.0/24・宛先 web-dmz・アプリ ssh・allow
    - deny-dmz-to-trust：dmz → trust・アプリ any・サービス any・deny
    - ［Commit］
5. **確かめる**
    - EXT-CL：curl http://203.0.113.10/。PA1：show session all（203.0.113.10 → 10.190.20.10）
    - EXT-CL：ssh root@203.0.113.10（届かない）。DMZ-WEB：ping 10.190.10.21（届かず、Traffic に deny-dmz-to-trust）

## お題 191 BIG-IP の冗長化と Palo Alto

対象のパラシ：「お題191\_BIG-IPの冗長化とPaloAlto\_BIG-IPとPaloAlto」（BIGIP\_ネットワーク・BIGIP\_冗長化・BIGIP\_LTM・PA\_オブジェクト・PA\_NAT・PA\_セキュリティ）。

### 作業の順番

1. **VLAN・Self IP・ルート**（BIGIP\_ネットワーク、BIGIP1 と BIGIP2 の両方）
    - BIG-IP の画面 › Network：VLAN external（1.1）・internal（1.2）・ha（1.3）、Self IP 3 つ（Floating でない方、パラシの機器の列の値）、ルート default → 10.191.20.1
2. **ConfigSync と Failover のアドレス**（BIGIP\_冗長化、両方）
    - Device Management：ConfigSync に ha の Self IP（BIGIP1 は 10.191.99.1）・Failover（Unicast）も同じ →「保存」
3. **信頼とデバイスグループ**（BIGIP\_冗長化、BIGIP1 だけ）
    - Device Trust：相手の Self IP 10.191.99.2・ホスト名 bigip2.minato.local・admin・パスワード admin →「信頼を追加」
    - Device Group：名前 dg_web・bigip1 と bigip2 にチェック・Network Failover →「作成（Sync-Failover）」
    - 上の「bigip1 から dg_web に同期」→ 同期の状態が In Sync。BIGIP1 が Active、BIGIP2 が Standby
4. **Floating Self IP と LTM**（BIGIP\_ネットワーク・BIGIP\_LTM、BIGIP1 だけ）
    - Self IP：10.191.30.1・/24・internal・Allow Default・traffic-group-1（Floating）
    - Monitors（mon_web）・Pools（pool_web）・Virtual Servers（vs_web 10.191.20.100:80、http、Auto Map）
    - 状態が Changes Pending → 「bigip1 から dg_web に同期」→ BIGIP2 の画面にも vs_web
5. **Palo Alto の公開**（PA\_オブジェクト・PA\_NAT・PA\_セキュリティ）
    - Objects：vip-public 203.0.113.12/32・vip-dmz 10.191.20.100/32
    - NAT：dnat-vip（untrust → untrust、vip-public、service-http → vip-dmz）。Security：allow-vip-in（untrust → dmz、vip-public、web-browsing）→［Commit］
6. **確かめる**
    - EXT-CL：curl http://203.0.113.12/（WEB1・WEB2）
    - BIGIP1 の画面で「Standby にする」→ BIGIP2 が Active → EXT-CL からもう一度（見える）
