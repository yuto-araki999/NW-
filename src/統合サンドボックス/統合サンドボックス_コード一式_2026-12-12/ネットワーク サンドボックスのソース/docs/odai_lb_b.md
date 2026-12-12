<!--SEC 187-->
## お題 187 BIG-IP の基本（VLAN・Self IP・プール・ヘルスモニター・仮想サーバー）

社内の Web（www.minato.local）を 2 台のサーバーで動かし、BIG-IP で 1 つのアドレス（VIP 10.187.30.100）にまとめて公開します。利用者は VIP につなぎ、BIG-IP が動いているサーバーを選んで振り分けます。サーバーが止まっても、ヘルスモニターが気づいて残りのサーバーだけに振ります。

### 機器と配線

機器：CORE（Catalyst 9300、VLAN 10・20・30 の SVI が .1、ルーティング）、BIGIP1（BIG-IP i5800、何も設定していない）、WEB1・WEB2（Rocky Linux、httpd が動いていて、トップページに自分の名前、/health.html に OK）、CL1（Linux、/etc/hosts に www.minato.local → 10.187.30.100）、PC1。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | CORE | GigabitEthernet1/0/1・1/0/2 | CL1・PC1 | Ethernet0（VLAN 10） |
| 2 | CORE | GigabitEthernet1/0/3・1/0/4 | WEB1・WEB2 | Ethernet0（VLAN 20） |
| 3 | CORE | GigabitEthernet1/0/5 | BIGIP1 | 1.1（VLAN 30、BIG-IP の外側） |
| 4 | CORE | GigabitEthernet1/0/6 | BIGIP1 | 1.2（VLAN 20、BIG-IP の内側） |

### 要件

1. BIGIP1 に VLAN external（1.1）と internal（1.2）を作り、Self IP（外側 10.187.30.5、内側 10.187.20.5）とデフォルトルート（10.187.30.1）を設定する。外側の Self IP は何も受け付けない（Port Lockdown：Allow None）
2. HTTP のヘルスモニター mon_web で、/health.html が 200 OK を返すことを確かめる
3. プール pool_web に WEB1・WEB2 の 80 番を入れ、mon_web を付ける
4. 仮想サーバー vs_web（10.187.30.100:80、HTTP プロファイル、SNAT Auto Map）で pool_web に振り分け、設定を保存する
5. CL1 から http://www.minato.local/ を何度か開くと、WEB1 と WEB2 が交互に答える

### パラメータシート

| 項目 | 値 |
| --- | --- |
| VLAN | external：インターフェース 1.1（untagged）、internal：1.2（untagged） |
| Self IP | 10.187.30.5/24（external、Allow None）、10.187.20.5/24（internal、Allow Default）。どちらも traffic-group-local-only |
| ルート | default：0.0.0.0/0 → 10.187.30.1 |
| モニター | mon_web（HTTP、親 http、間隔 5 秒・タイムアウト 16 秒）、Send String：GET /health.html HTTP/1.1\r\nHost: www.minato.local\r\nConnection: close\r\n\r\n、Receive String：200 OK |
| プール | pool_web：10.187.20.11:80・10.187.20.12:80、Round Robin、モニター mon_web |
| 仮想サーバー | vs_web：10.187.30.100:80、TCP、プロファイル tcp・http、プール pool_web、SNAT Auto Map |

### 進める順番

1. BIGIP1：Network › VLANs で external（1.1）・internal（1.2）→ Self IPs で 2 つ → Routes で default（tmsh なら create net vlan・net self・net route）
2. BIGIP1 から ping 10.187.20.11（内側から届くか）
3. Local Traffic › Monitors で mon_web → Pools で pool_web（メンバー 2 台、モニター mon_web）→ 10 秒ほどでメンバーが緑（available）
4. Local Traffic › Virtual Servers で vs_web（宛先 10.187.30.100、ポート 80、HTTP プロファイル http、プール pool_web、SNAT Auto Map）。tmsh なら最後に save sys config
5. CL1：curl http://www.minato.local/ を何度か。BIGIP1：show sys connection・tail /var/log/ltm

### つまずきやすい点

- VLAN に Self IP を付けないと、その VLAN では通信できない（BIG-IP 自身のアドレスがない）
- Receive String は応答（ステータス行・ヘッダー・本文）に含まれていれば up。応答の中身と合わない文字にすると、サーバーは動いているのに全部 down になる
- SNAT を付けないと、サーバーの戻りは自分のゲートウェイ（CORE）に行き、BIG-IP を通らない。BIG-IP は返事を受け取れず、利用者は RST（Connection reset by peer）になる
- SNAT Auto Map にすると、サーバーのアクセスログの送信元は BIG-IP の Self IP（10.187.20.5）になる（お題 188 で利用者のアドレスを残す）
- tmsh の変更は save sys config をしないと、再起動で消える
- メンバーは「アドレス:ポート」。ポートを間違えるとモニターでそのメンバーだけ down になる

### 確認項目

- [ ] BIGIP1 の show ltm pool pool_web members で 2 台とも available（Monitor Status : up）。/var/log/ltm に monitor status up
- [ ] show ltm virtual vs_web が available、list ltm virtual vs_web に destination 10.187.30.100:http・type automap
- [ ] CL1 から ping 10.187.30.100 が届き、curl http://www.minato.local/ を 2 回で WEB1 と WEB2 が交互に出る
- [ ] show sys connection に、利用者 10.187.10.21 → 10.187.30.100:80 と、BIG-IP 10.187.20.5 → メンバー:80 の組が出る。WEB1 のアクセスログの送信元は 10.187.20.5

### セキュリティ試験

- [ ] 外側の Self IP は何も受けない：CL1 から curl http://10.187.30.5/ → つながらない（Port Lockdown：Allow None）
- [ ] 仮想サーバーにないポートは受けない：CL1 から curl http://10.187.30.100:8080/ → Connection refused

<!--SEC 188-->
## お題 188 HTTPS とパーシステンス（SSL オフロード・HTTP から HTTPS へ・Cookie・X-Forwarded-For）

お題 187 の www を HTTPS にします。証明書は BIG-IP が持ち、HTTPS は BIG-IP で終えて、サーバーとは今までどおり HTTP で話します（SSL オフロード）。http で来た利用者は https に転送し、ログインしたまま別のサーバーに振られないよう、同じ利用者は同じサーバーに振ります。サーバーのアクセスログには、BIG-IP ではなく本当の利用者のアドレスを残します。

### 機器と配線

お題 187 と同じです（お題 187 の完成形：vs_web で HTTP を WEB1・WEB2 に振り分け済み）。アドレスは 10.188.x.x で、www.minato.local は 10.188.30.100 です。

### 要件

1. 証明書と鍵 www を作る（自己署名、CN・SAN は www.minato.local、365 日）
2. Client SSL プロファイル cs_www（証明書と鍵は www）と、X-Forwarded-For を入れる HTTP プロファイル http_xff を作る
3. 仮想サーバー vs_web_https（10.188.30.100:443）で HTTPS を終え、pool_web の 80 番に振る。パーシステンスは Cookie、SNAT は Auto Map
4. vs_web（80 番）に来たものは HTTPS に転送する（iRule _sys_https_redirect）
5. WEB1・WEB2 の httpd のアクセスログの先頭を、X-Forwarded-For（利用者のアドレス）にする

### パラメータシート

| 項目 | 値 |
| --- | --- |
| 証明書と鍵 | www（RSA 2048、自己署名）、Common Name www.minato.local、SAN DNS:www.minato.local、有効期間 365 日 |
| プロファイル | cs_www（Client SSL、親 clientssl、cert-key-chain：www の証明書と鍵）、http_xff（HTTP、親 http、Insert X-Forwarded-For：Enabled） |
| 仮想サーバー | vs_web_https：10.188.30.100:443、プロファイル tcp・http_xff・cs_www（clientside）、プール pool_web、パーシステンス cookie、SNAT Auto Map |
| 転送 | vs_web（10.188.30.100:80）：iRule _sys_https_redirect（HTTP プロファイルが要る） |
| サーバーのログ | /etc/httpd/conf/httpd.conf の LogFormat … combined の %h を %{X-Forwarded-For}i に → systemctl reload httpd |

### 進める順番

1. BIGIP1：System › Certificate Management で www を自己署名で作る（tmsh：create sys crypto key www … gen-certificate common-name www.minato.local …）
2. Local Traffic › Profiles で cs_www（証明書 www）と http_xff（Insert X-Forwarded-For）
3. Virtual Servers で vs_web_https（443、HTTP プロファイル http_xff、SSL cs_www、プール pool_web、パーシステンス cookie、SNAT Auto Map）→ CL1：curl -k -i https://www.minato.local/
4. vs_web に iRule _sys_https_redirect → CL1：curl -I http://www.minato.local/ に 302 と Location
5. CL1：curl -k -i で返る Set-Cookie の値を -b で付けて何度か開く → 同じサーバー
6. WEB1・WEB2：LogFormat を変えて reload → CL1 から開いて、access_log の先頭が 10.188.10.21

### つまずきやすい点

- 自己署名の証明書は、curl でそのまま開くと「self-signed certificate」で止まる（-k で確かめる。本番は社内 CA や公的 CA の証明書を取り込む）
- HTTPS の仮想サーバーに Client SSL プロファイルがないと、BIG-IP は暗号を解けず、中身（HTTP）を見られない。Cookie パーシステンス・X-Forwarded-For・iRule の HTTP:: には HTTP プロファイルが要る
- http（80）で来たものを https に転送するのは vs_web 側（iRule）。vs_web_https に付けても意味がない
- Cookie の名前は BIGipServer＜プール名＞。値はメンバーのアドレスとポートを数字にしたもの（10.188.20.11:80 なら 185908234.20480.0000）
- X-Forwarded-For は BIG-IP が入れるだけ。サーバーのログに出すには LogFormat を変える（%{X-Forwarded-For}i）

### 確認項目

- [ ] list sys crypto cert www に CN=www.minato.local。show ltm virtual vs_web_https が available
- [ ] CL1：curl -k -i https://www.minato.local/ が 200 で、Set-Cookie: BIGipServerpool_web=… が付く。curl -k なしは self-signed certificate で止まる
- [ ] CL1：curl -I http://www.minato.local/ が 302 Found・Location: https://www.minato.local/。curl -k -L で表示される
- [ ] 同じ Cookie を付けると、何度開いても同じサーバー（WEB1 の Cookie なら WEB1）
- [ ] WEB1 の access_log の先頭が利用者のアドレス 10.188.10.21

<!--SEC 189-->
## お題 189 Palo Alto の基本（インターフェース・ゾーン・セキュリティポリシー・送信元 NAT）

本社のインターネットの出口に Palo Alto（PA1）を入れます。社内（trust）からインターネット（untrust）へは、Web（web-browsing・ssl）と DNS・ping だけを許可し、社内のアドレスは PA1 の外側のアドレスに変えて出します（送信元 NAT）。設定は候補に入るだけなので、最後に Commit します。

### 機器と配線

機器：PA1（PA-VM、何も設定していない）、ISP-RTR（インターネット側のルーター、203.0.113.1/28・198.51.100.1/24 設定済み。社内のアドレスは知らない）、SW-INET と EXT-WEB（198.51.100.10、httpd）、SW-TRUST と CL1（Linux）・PC1（10.189.10.21・.22、ゲートウェイ 10.189.10.1）。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | PA1 | ethernet1/1 | ISP-RTR | GigabitEthernet0/0 |
| 2 | ISP-RTR | GigabitEthernet0/1 | SW-INET | GigabitEthernet0/1 |
| 3 | SW-INET | FastEthernet0/1 | EXT-WEB | Ethernet0 |
| 4 | PA1 | ethernet1/2 | SW-TRUST | GigabitEthernet0/1 |
| 5 | SW-TRUST | FastEthernet0/1・0/2 | CL1・PC1 | Ethernet0 |

### 要件

1. ethernet1/1 を untrust（203.0.113.2/28）、ethernet1/2 を trust（10.189.10.1/24）の L3 インターフェースにし、仮想ルーター default に入れる。デフォルトルートは 203.0.113.1
2. 社内から PA1（10.189.10.1）に ping できるよう、管理プロファイル allow-ping を ethernet1/2 に付ける
3. セキュリティポリシー allow-out：trust → untrust、送信元 10.189.10.0/24、アプリ web-browsing・ssl・dns・ping、サービス application-default、許可
4. NAT ルール snat-out：trust → untrust、送信元 10.189.10.0/24 を ethernet1/1 のアドレスに変える（dynamic-ip-and-port）
5. Commit して、CL1 から EXT-WEB が見え、ssh などほかの通信は止まる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| インターフェース | ethernet1/1：Layer3、203.0.113.2/28、ゾーン untrust。ethernet1/2：Layer3、10.189.10.1/24、ゾーン trust、管理プロファイル allow-ping |
| 管理プロファイル | allow-ping：ping yes（ssh・https は no） |
| 仮想ルーター | default：ethernet1/1・1/2、スタティックルート default-route 0.0.0.0/0 → 203.0.113.1 |
| セキュリティ | allow-out：from trust to untrust、source 10.189.10.0/24、destination any、application web-browsing・ssl・dns・ping、service application-default、action allow |
| NAT | snat-out：from trust to untrust、source 10.189.10.0/24、destination any、service any、送信元変換 dynamic-ip-and-port（interface-address ethernet1/1） |

### 進める順番

1. PA1：Network › Interface Mgmt で allow-ping → Zones で untrust・trust → Interfaces で ethernet1/1・1/2（IP・ゾーン・仮想ルーター default）→ Virtual Routers でデフォルトルート
2. Commit → CL1：ping 10.189.10.1
3. Policies › Security で allow-out → Commit → CL1：curl http://198.51.100.10/（まだタイムアウト：インターネットは 10.189.x を知らない）
4. Policies › NAT で snat-out → Commit → CL1：curl が表示される
5. Monitor › Traffic（show log traffic）・show session all で、allow-out と NAT 後のアドレス（203.0.113.2）を見る

### つまずきやすい点

- 設定しても Commit するまで動かない。画面の「コミットしていない変更があります」と、CLI の show running … はコミット済みの設定
- L3 のインターフェースは、IP・ゾーン・仮想ルーターの 3 つがそろって使える。どれかが欠けると通らない
- 自分のアドレスへの ping は、インターフェースの管理プロファイルで許可する（セキュリティポリシーではない）
- ゾーンをまたぐ通信は、どのルールにも一致しないと interzone-default で拒否。既定ではログにも残らない（test security-policy-match で確かめる）
- application-default は「そのアプリの標準のポート」だけ。web-browsing を 8080 で通したいなら、サービスを明示する
- 送信元 NAT がないと、行きは出ていくが戻りが来ない（インターネット側は 10.189.x を知らない）

### 確認項目

- [ ] show interface all で ethernet1/1 が untrust・vr:default・203.0.113.2/28、ethernet1/2 が trust・10.189.10.1/24。show routing route にデフォルトルート
- [ ] CL1 から 10.189.10.1 に ping が届く
- [ ] CL1 から curl http://198.51.100.10/ が表示され、ping 198.51.100.10 も届く
- [ ] show session all で送信元が 203.0.113.2 に変わっている（NS）。show log traffic に allow-out・allow

### セキュリティ試験

- [ ] 許可していないアプリは止まる：CL1 から ssh root@198.51.100.10 → タイムアウト。test security-policy-match（ポート 22）で interzone-default・deny
- [ ] インターネットから社内には入れない：test security-policy-match from untrust to trust … → interzone-default・deny

<!--SEC 190-->
## お題 190 Palo Alto で DMZ を公開（宛先 NAT とゾーンの考え方）

お題 189 の構成に DMZ（ethernet1/3）を作り、DMZ の Web サーバー（DMZ-WEB）を公開用のアドレス 203.0.113.10 でインターネットに公開します。管理者は社内から DMZ-WEB に ssh でき、DMZ のサーバーからは社内に入れないようにします（公開サーバーが乗っ取られても社内を守る）。

### 機器と配線

お題 189 の完成形（社内からインターネットへ出られる）に、DMZ-WEB（10.190.20.10、ゲートウェイ 10.190.20.1、httpd）を PA1 の ethernet1/3 に、インターネットの利用者 EXT-CL（198.51.100.50）を SW-INET の FastEthernet0/2 につなぎました。ethernet1/3 はまだ設定していません。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | PA1 | ethernet1/3 | DMZ-WEB | Ethernet0 |
| 2 | SW-INET | FastEthernet0/2 | EXT-CL | Ethernet0 |
| 3〜 | （お題 189 と同じ） | | | |

### 要件

1. ethernet1/3 を dmz（10.190.20.1/24、管理プロファイル allow-ping）にして仮想ルーター default に入れる
2. アドレスオブジェクト web-public（203.0.113.10）・web-dmz（10.190.20.10）を作る
3. 宛先 NAT dnat-web：インターネットから web-public への HTTP を web-dmz に変える
4. セキュリティポリシー：allow-web-in（untrust → dmz、web-public の web-browsing を許可）、allow-admin-ssh（trust の 10.190.10.0/24 → dmz の web-dmz、ssh を許可）、deny-dmz-to-trust（dmz → trust はすべて拒否）
5. Commit して、EXT-CL から http://203.0.113.10/ が見え、ssh などは届かず、DMZ-WEB から社内へは届かない

### パラメータシート

| 項目 | 値 |
| --- | --- |
| インターフェース | ethernet1/3：Layer3、10.190.20.1/24、ゾーン dmz、管理プロファイル allow-ping、仮想ルーター default |
| アドレス | web-public：203.0.113.10/32、web-dmz：10.190.20.10/32 |
| NAT | dnat-web：from untrust to untrust、source any、destination web-public、service service-http、宛先変換 translated-address web-dmz |
| セキュリティ（上から） | allow-out（お題 189）→ allow-web-in：from untrust to dmz、destination web-public、application web-browsing、service application-default、allow → allow-admin-ssh：from trust to dmz、source 10.190.10.0/24、destination web-dmz、application ssh、allow → deny-dmz-to-trust：from dmz to trust、any、deny |

### 進める順番

1. PA1：Zones で dmz → Interfaces で ethernet1/3（IP・dmz・default・allow-ping）→ Commit → DMZ-WEB：ping 10.190.20.1
2. Objects › Addresses で web-public・web-dmz
3. Policies › NAT で dnat-web（宛先ゾーンは untrust、宛先は web-public）→ Policies › Security で allow-web-in・allow-admin-ssh・deny-dmz-to-trust → Commit
4. EXT-CL：curl http://203.0.113.10/ → show session all（203.0.113.10 → 10.190.20.10 に変換）・show log traffic
5. EXT-CL：ssh root@203.0.113.10（届かない）、DMZ-WEB：ping 10.190.10.21（届かず、ログに deny-dmz-to-trust）

### つまずきやすい点

- NAT ルールの to（宛先ゾーン）は、変換前の宛先 203.0.113.10 がいるゾーン＝untrust。dmz にすると一致しない
- セキュリティポリシーの宛先は変換前のアドレス（web-public）、宛先ゾーンは変換後のゾーン（dmz）。web-dmz にすると一致しない
- 公開用のアドレス 203.0.113.10 は PA1 のインターフェースにないが、PA1 が代わりに ARP に答える（NAT のアドレスが外側のサブネットの中にあるとき）
- サービス service-http は tcp/80・8080。dnat-web を service-http にしたので、ssh（22）は変換されず届かない
- deny-dmz-to-trust がなくても interzone-default で拒否されるが、明示したルールにするとログに残る（調べやすい）

### 確認項目

- [ ] show interface ethernet1/3 で Zone: dmz・Virtual router default。DMZ-WEB から 10.190.20.1 に ping が届く
- [ ] show running nat-policy に dnat-web（translate-to "dst: web-dmz"）。test nat-policy-match（untrust → untrust、203.0.113.10:80）で dnat-web
- [ ] EXT-CL から curl http://203.0.113.10/ で DMZ-WEB のページ。show session all で 203.0.113.10[80]/dmz → 10.190.20.10[80]
- [ ] test security-policy-match（trust → dmz、ssh）で allow-admin-ssh。CL1 からインターネットの Web は今までどおり見える

### セキュリティ試験

- [ ] 公開していないポートは届かない：EXT-CL から ssh root@203.0.113.10 → タイムアウト
- [ ] DMZ から社内へは行けない：DMZ-WEB から ping 10.190.10.21 → 届かず、show log traffic に deny-dmz-to-trust・deny

<!--SEC 191-->
## お題 191 BIG-IP の冗長化と Palo Alto（Active-Standby・ConfigSync・公開の組み合わせ）

インターネットに公開する Web を、DMZ の BIG-IP 2 台（Active-Standby）で受けます。Palo Alto（PA1）が公開用のアドレス 203.0.113.12 を BIG-IP の仮想サーバー（10.191.20.100）に変え、BIG-IP が WEB1・WEB2 に振り分けます。BIG-IP は設定を同期（ConfigSync）し、Active の機器が止まっても Standby の機器が引き継ぎます。

### 機器と配線

機器：PA1（社内⇔インターネットと、DMZ の ethernet1/3＝10.191.20.1/24 は設定済み）、ISP-RTR・SW-INET・EXT-WEB・EXT-CL、SW-TRUST・CL1・PC1（10.191.10.0/24）、SW-DMZ（L2）、BIGIP1・BIGIP2（何も設定していない）、SW-SRV（L2）、WEB1・WEB2（10.191.30.21・.22、ゲートウェイは BIG-IP の Floating Self IP 10.191.30.1）。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | PA1 | ethernet1/3 | SW-DMZ | GigabitEthernet0/1 |
| 2 | SW-DMZ | FastEthernet0/1・0/2 | BIGIP1・BIGIP2 | 1.1（external） |
| 3 | BIGIP1 | 1.3 | BIGIP2 | 1.3（HA 用） |
| 4 | SW-SRV | FastEthernet0/1・0/2 | BIGIP1・BIGIP2 | 1.2（internal） |
| 5 | SW-SRV | FastEthernet0/3・0/4 | WEB1・WEB2 | Ethernet0 |
| 6〜 | （PA1 から外側・社内はお題 189・190 と同じ） | | | |

### 要件

1. BIGIP1・BIGIP2 に VLAN external（1.1）・internal（1.2）・ha（1.3）と Self IP、デフォルトルート（10.191.20.1）を作る。ConfigSync と Failover（Unicast）のアドレスは ha の Self IP
2. BIGIP1 で BIGIP2 を信頼し（Device Trust）、デバイスグループ dg_web（Sync-Failover、Network Failover）を作って、最初の同期をする
3. BIGIP1 で Floating Self IP 10.191.30.1（traffic-group-1）、モニター・プール・仮想サーバー vs_web（10.191.20.100:80、SNAT Auto Map）を作り、dg_web に同期する
4. PA1 で宛先 NAT dnat-vip（203.0.113.12 の HTTP → 10.191.20.100）とセキュリティポリシー allow-vip-in（untrust → dmz、宛先 203.0.113.12、web-browsing）を作って Commit
5. EXT-CL から http://203.0.113.12/ が見え、BIGIP1 を Standby にしても（Active が BIGIP2 になっても）見える

### パラメータシート

| 項目 | BIGIP1 | BIGIP2 |
| --- | --- | --- |
| ホスト名（デバイス名） | bigip1.minato.local | bigip2.minato.local |
| Self IP external（1.1、Allow None） | 10.191.20.11/24 | 10.191.20.12/24 |
| Self IP internal（1.2、Allow Default） | 10.191.30.11/24 | 10.191.30.12/24 |
| Self IP ha（1.3、Allow Default） | 10.191.99.1/30 | 10.191.99.2/30 |
| ConfigSync・Failover Unicast | 10.191.99.1 | 10.191.99.2 |
| ルート | default → 10.191.20.1 | default → 10.191.20.1 |

| 項目 | 値 |
| --- | --- |
| Device Trust | BIGIP1 で追加：10.191.99.2、bigip2.minato.local、admin／admin |
| デバイスグループ | dg_web：Sync-Failover、メンバー bigip1・bigip2、Network Failover 有効、自動同期なし |
| Floating Self IP | 10.191.30.1/24（internal、traffic-group-1、Allow Default）＝WEB1・WEB2 のゲートウェイ |
| LTM（BIGIP1 で作って同期） | モニター mon_web（GET /health.html、Host www.minato.example、200 OK）、プール pool_web（10.191.30.21:80・.22:80）、vs_web 10.191.20.100:80（http、SNAT Auto Map） |
| PA1 | アドレス vip-public 203.0.113.12/32・vip-dmz 10.191.20.100/32、NAT dnat-vip（untrust → untrust、vip-public、service-http → vip-dmz）、セキュリティ allow-vip-in（untrust → dmz、vip-public、web-browsing、application-default、allow） |

### 進める順番

1. BIGIP1・BIGIP2：VLAN・Self IP・ルート → Device Management › Devices で ConfigSync と Failover のアドレス（ha の Self IP）
2. BIGIP1：Device Trust で BIGIP2 を追加 → Device Groups で dg_web → 同期（Sync）。show cm sync-status が In Sync、BIGIP1 が Active
3. BIGIP1：Floating Self IP・モニター・プール・vs_web → 状態が Changes Pending になる → dg_web に同期 → BIGIP2 にも vs_web がある
4. PA1：アドレス・dnat-vip・allow-vip-in → Commit → EXT-CL：curl http://203.0.113.12/
5. BIGIP1 を Standby にする（画面の「Standby にする」、tmsh の run sys failover standby）→ BIGIP2 が Active → EXT-CL から見える

### つまずきやすい点

- 信頼（Device Trust）は相手の Self IP に HTTPS で問い合わせる。相手の Self IP の Port Lockdown が Allow None だとつながらない（ha は Allow Default）
- デバイスグループを作っただけでは設定は同じにならない。最初の同期と、変えるたびの同期（Changes Pending → Sync）が要る
- 同期されるのは LTM の設定と Floating Self IP。VLAN と Floating でない Self IP、ルート、ConfigSync のアドレスは機器ごと（両方に入れる）
- 仮想アドレスと Floating Self IP は Active の機器だけが受ける。Standby の機器の Self IP（.12）に向けても公開サイトは見えない
- PA1 のセキュリティポリシーの宛先は、変換前の 203.0.113.12（vip-public）。10.191.20.100 にすると一致しない

### 確認項目

- [ ] BIGIP1 の show cm sync-status が In Sync、show cm failover-status で bigip1 が active、bigip2 が standby
- [ ] BIGIP2 の list ltm virtual vs_web に destination 10.191.20.100:http（同期された）
- [ ] EXT-CL から curl http://203.0.113.12/ を 2 回で WEB1・WEB2。BIGIP1 の show sys connection に 198.51.100.50 → 10.191.20.100:80 → 10.191.30.1（Floating）
- [ ] BIGIP1 を Standby にすると BIGIP2 が Failover active、EXT-CL からは見えたまま。WEB2 から 10.191.30.1 に ping が届く

### セキュリティ試験

- [ ] BIG-IP の外側の Self IP は何も受けない：EXT-CL から PA1 経由で届く先は仮想サーバーだけ（CL1 から curl http://10.191.20.11/ → つながらない）
- [ ] 公開アドレスでも HTTP 以外は届かない：EXT-CL から ssh root@203.0.113.12 → タイムアウト
