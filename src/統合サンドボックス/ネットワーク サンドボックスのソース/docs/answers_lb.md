<!--SEC a187-->
## 解答例 お題 187 BIG-IP の基本

1. VLAN・Self IP・デフォルトルート

BIGIP1：

```
tmsh
create net vlan external interfaces add { 1.1 { untagged } }
create net vlan internal interfaces add { 1.2 { untagged } }
create net self 10.187.30.5 address 10.187.30.5/24 vlan external allow-service none
create net self 10.187.20.5 address 10.187.20.5/24 vlan internal allow-service default
create net route default network default gw 10.187.30.1
quit
```

確認：

```
[root@bigip1] config # tmsh list net self
[root@bigip1] config # tmsh show net route
[root@bigip1] config # ping -c 2 10.187.20.11
```

2. ヘルスモニター mon_web

BIGIP1：

```
tmsh
create ltm monitor http mon_web defaults-from http send "GET /health.html HTTP/1.1\r\nHost: www.minato.local\r\nConnection: close\r\n\r\n" recv "200 OK"
quit
```

確認：

```
[root@bigip1] config # tmsh list ltm monitor http mon_web
```

3. プール pool_web（WEB1・WEB2 の 80 番）

BIGIP1：

```
tmsh
create ltm pool pool_web members add { 10.187.20.11:80 10.187.20.12:80 } monitor mon_web
quit
```

（4 秒ほど待つ）

確認：

```
[root@bigip1] config # tmsh show ltm pool pool_web members
[root@bigip1] config # tail -n 5 /var/log/ltm
```

4. 仮想サーバー vs_web（10.187.30.100:80、SNAT Auto Map）と保存

BIGIP1：

```
tmsh
create ltm virtual vs_web destination 10.187.30.100:80 ip-protocol tcp profiles add { http } pool pool_web source-address-translation { type automap }
save sys config
quit
```

確認：

```
[root@bigip1] config # tmsh show ltm virtual vs_web
[root@bigip1] config # tmsh list ltm virtual vs_web
```

5. CL1 から www に何度かアクセス → WEB1・WEB2 に交互

確認：

```
CL1# ping -c 2 10.187.30.100
CL1# curl http://www.minato.local/
CL1# curl http://www.minato.local/
[root@bigip1] config # tmsh show sys connection
WEB1# grep 'GET / HTTP' /var/log/httpd/access_log | tail -n 1
```

考え方：BIG-IP は利用者の接続を仮想サーバーでいったん受け止め、プールから 1 台選んで、あらためて自分からサーバーにつなぎます（フルプロキシ）。サーバーの返事は BIG-IP に戻らないといけないので、サーバーのゲートウェイが BIG-IP でないときは SNAT（Auto Map）で送信元を BIG-IP の Self IP にします。ヘルスモニターは「動いているか」を決まった間隔で確かめ、down のメンバーには振りません。

<!--SEC a188-->
## 解答例 お題 188 HTTPS とパーシステンス

1. 証明書と鍵 www（自己署名）

（4 秒ほど待つ）

BIGIP1：

```
tmsh
create sys crypto key www key-size 2048 gen-certificate common-name www.minato.local subject-alternative-name "DNS:www.minato.local" lifetime 365
quit
```

確認：

```
[root@bigip1] config # tmsh list sys crypto cert www
```

2. Client SSL プロファイル cs_www と HTTP プロファイル http_xff

BIGIP1：

```
tmsh
create ltm profile client-ssl cs_www defaults-from clientssl cert-key-chain replace-all-with { www { cert www key www } }
create ltm profile http http_xff defaults-from http insert-xforwarded-for enabled
quit
```

確認：

```
[root@bigip1] config # tmsh list ltm profile client-ssl cs_www
[root@bigip1] config # tmsh list ltm profile http http_xff
```

3. vs_web_https（443、SSL オフロード・Cookie パーシステンス）

BIGIP1：

```
tmsh
create ltm virtual vs_web_https destination 10.188.30.100:443 ip-protocol tcp profiles add { http_xff cs_www { context clientside } } pool pool_web persist replace-all-with { cookie } source-address-translation { type automap }
quit
```

確認：

```
[root@bigip1] config # tmsh show ltm virtual vs_web_https
CL1# curl -k -i https://www.minato.local/
CL1# curl https://www.minato.local/
```

4. vs_web（80）は HTTPS に転送（_sys_https_redirect）と保存

BIGIP1：

```
tmsh
modify ltm virtual vs_web rules { _sys_https_redirect }
save sys config
quit
```

確認：

```
CL1# curl -I http://www.minato.local/
CL1# curl -k -L http://www.minato.local/
```

5. Cookie で同じサーバーに

確認：

```
CL1# curl -k -b 'BIGipServerpool_web=185908234.20480.0000' https://www.minato.local/
CL1# curl -k -b 'BIGipServerpool_web=185908234.20480.0000' https://www.minato.local/
CL1# curl -k -b 'BIGipServerpool_web=185908234.20480.0000' https://www.minato.local/
CL1# curl -k -s -b 'BIGipServerpool_web=185908234.20480.0000' https://www.minato.local/ | grep -c WEB2
```

6. WEB1・WEB2：アクセスログに利用者のアドレス（X-Forwarded-For）

WEB1：

```
sed -i 's/LogFormat "%h /LogFormat "%{X-Forwarded-For}i /' /etc/httpd/conf/httpd.conf
systemctl reload httpd
```

WEB2：

```
sed -i 's/LogFormat "%h /LogFormat "%{X-Forwarded-For}i /' /etc/httpd/conf/httpd.conf
systemctl reload httpd
```

確認：

```
CL1# curl -k -s -b 'BIGipServerpool_web=185908234.20480.0000' https://www.minato.local/
WEB1# grep 'X-Forwarded-For' /etc/httpd/conf/httpd.conf
WEB1# grep 'GET / HTTP' /var/log/httpd/access_log | tail -n 1
```

考え方：HTTPS を BIG-IP で終えると、BIG-IP は HTTP の中身（ヘッダー・Cookie・URL）を見られるようになり、Cookie パーシステンス・X-Forwarded-For・iRule が使えます。証明書と鍵は Client SSL プロファイルにまとめて仮想サーバーに付けます。SNAT でサーバーのログの送信元が BIG-IP になる代わりに、X-Forwarded-For で本当の利用者を伝えます。

<!--SEC a189-->
## 解答例 お題 189 Palo Alto の基本

1. インターフェース・ゾーン・仮想ルーター・管理プロファイル → コミット

PA1：

```
configure
set network profiles interface-management-profile allow-ping ping yes
set network interface ethernet ethernet1/1 layer3 ip 203.0.113.2/28
set network interface ethernet ethernet1/2 layer3 ip 10.189.10.1/24
set network interface ethernet ethernet1/2 layer3 interface-management-profile allow-ping
set zone untrust network layer3 ethernet1/1
set zone trust network layer3 ethernet1/2
set network virtual-router default interface [ ethernet1/1 ethernet1/2 ]
set network virtual-router default routing-table ip static-route default-route destination 0.0.0.0/0 nexthop ip-address 203.0.113.1
commit
exit
```

確認：

```
admin@PA1> show interface all
admin@PA1> show routing route
CL1# ping -c 2 10.189.10.1
```

2. セキュリティポリシー allow-out（trust → untrust）

PA1：

```
configure
set rulebase security rules allow-out from trust to untrust source 10.189.10.0/24 destination any application [ web-browsing ssl dns ping ] service application-default action allow
commit
exit
```

確認：

```
admin@PA1> show running security-policy
admin@PA1> test security-policy-match from trust to untrust source 10.189.10.21 destination 198.51.100.10 protocol 6 destination-port 80 application web-browsing
```

3. 送信元 NAT snat-out → インターネットへ出られる

PA1：

```
configure
set rulebase nat rules snat-out from trust to untrust source 10.189.10.0/24 destination any service any source-translation dynamic-ip-and-port interface-address interface ethernet1/1
commit
exit
```

確認：

```
CL1# curl http://198.51.100.10/
CL1# ping -c 2 198.51.100.10
admin@PA1> show session all
admin@PA1> show log traffic
```

4. 許可していない通信（ssh）は拒否

確認：

```
CL1# ssh -o ConnectTimeout=3 root@198.51.100.10
admin@PA1> test security-policy-match from trust to untrust source 10.189.10.21 destination 198.51.100.10 protocol 6 destination-port 22
```

考え方：Palo Alto は「インターフェースをゾーンに入れる → ゾーンの向きでポリシーを書く」の順です。L3 のインターフェースは IP・ゾーン・仮想ルーターの 3 つがそろって使えます。ポリシーはアプリ（App-ID）で書き、サービスは application-default（そのアプリの標準のポート）が基本です。設定は Commit してはじめて動きます。

<!--SEC a190-->
## 解答例 お題 190 Palo Alto で DMZ を公開

1. DMZ のインターフェース ethernet1/3 とゾーン dmz

PA1：

```
configure
set network interface ethernet ethernet1/3 layer3 ip 10.190.20.1/24
set network interface ethernet ethernet1/3 layer3 interface-management-profile allow-ping
set zone dmz network layer3 ethernet1/3
set network virtual-router default interface ethernet1/3
commit
exit
```

確認：

```
admin@PA1> show interface ethernet1/3
DMZ-WEB# ping -c 2 10.190.20.1
```

2. アドレスと宛先 NAT dnat-web（203.0.113.10 → DMZ-WEB）

PA1：

```
configure
set address web-public ip-netmask 203.0.113.10/32
set address web-dmz ip-netmask 10.190.20.10/32
set rulebase nat rules dnat-web from untrust to untrust source any destination web-public service service-http destination-translation translated-address web-dmz
commit
exit
```

確認：

```
admin@PA1> show running nat-policy
admin@PA1> test nat-policy-match from untrust to untrust source 198.51.100.50 destination 203.0.113.10 protocol 6 destination-port 80
```

3. セキュリティポリシー：公開・管理の ssh・DMZ から社内は拒否

PA1：

```
configure
set rulebase security rules allow-web-in from untrust to dmz source any destination web-public application web-browsing service application-default action allow
set rulebase security rules allow-admin-ssh from trust to dmz source 10.190.10.0/24 destination web-dmz application ssh service application-default action allow
set rulebase security rules deny-dmz-to-trust from dmz to trust source any destination any application any service any action deny
commit
exit
```

確認：

```
EXT-CL# curl http://203.0.113.10/
admin@PA1> show session all
admin@PA1> show log traffic
admin@PA1> test security-policy-match from trust to dmz source 10.190.10.21 destination 10.190.20.10 protocol 6 destination-port 22 application ssh
```

4. 公開していないもの・DMZ から社内は届かない

確認：

```
EXT-CL# ssh -o ConnectTimeout=3 root@203.0.113.10
DMZ-WEB# ping -c 1 -W 2 10.190.10.21
admin@PA1> show log traffic
CL1# curl http://198.51.100.10/
```

考え方：宛先 NAT では、NAT ルールとセキュリティポリシーで見るものが違います。NAT ルールは「変換前」で一致させます（宛先ゾーンは 203.0.113.10 がいる untrust）。セキュリティポリシーは、宛先アドレスは変換前（web-public）、宛先ゾーンは変換後（dmz）で書きます。DMZ から社内への拒否は明示しておくと、ログで見つけやすくなります。

<!--SEC a191-->
## 解答例 お題 191 BIG-IP の冗長化と Palo Alto

1. BIGIP1・BIGIP2：VLAN・Self IP・ルート・ConfigSync と Failover のアドレス

BIGIP1：

```
tmsh
create net vlan external interfaces add { 1.1 { untagged } }
create net vlan internal interfaces add { 1.2 { untagged } }
create net vlan ha interfaces add { 1.3 { untagged } }
create net self 10.191.20.11 address 10.191.20.11/24 vlan external allow-service none
create net self 10.191.30.11 address 10.191.30.11/24 vlan internal allow-service default
create net self 10.191.99.1 address 10.191.99.1/30 vlan ha allow-service default
create net route default network default gw 10.191.20.1
modify cm device bigip1.minato.local configsync-ip 10.191.99.1 unicast-address { { ip 10.191.99.1 } }
save sys config
quit
```

BIGIP2：

```
tmsh
create net vlan external interfaces add { 1.1 { untagged } }
create net vlan internal interfaces add { 1.2 { untagged } }
create net vlan ha interfaces add { 1.3 { untagged } }
create net self 10.191.20.12 address 10.191.20.12/24 vlan external allow-service none
create net self 10.191.30.12 address 10.191.30.12/24 vlan internal allow-service default
create net self 10.191.99.2 address 10.191.99.2/30 vlan ha allow-service default
create net route default network default gw 10.191.20.1
modify cm device bigip2.minato.local configsync-ip 10.191.99.2 unicast-address { { ip 10.191.99.2 } }
save sys config
quit
```

確認：

```
[root@bigip1] config # ping -c 2 10.191.99.2
[root@bigip1] config # ping -c 2 10.191.30.21
[root@bigip2] config # tmsh list cm device
```

2. BIGIP1：信頼・デバイスグループ dg_web・最初の同期

BIGIP1：

```
tmsh
modify cm trust-domain Root ca-devices add { 10.191.99.2 } name bigip2.minato.local username admin password admin
create cm device-group dg_web devices add { bigip1.minato.local bigip2.minato.local } type sync-failover network-failover enabled auto-sync disabled
run cm config-sync to-group dg_web
quit
```

確認：

```
[root@bigip1] config # tmsh show cm sync-status
[root@bigip1] config # tmsh show cm failover-status
[root@bigip2] config # tmsh show sys failover
```

3. BIGIP1：Floating Self IP・モニター・プール・仮想サーバー → 同期

BIGIP1：

```
tmsh
create net self 10.191.30.1 address 10.191.30.1/24 vlan internal allow-service default traffic-group traffic-group-1
create ltm monitor http mon_web defaults-from http send "GET /health.html HTTP/1.1\r\nHost: www.minato.example\r\nConnection: close\r\n\r\n" recv "200 OK"
create ltm pool pool_web members add { 10.191.30.21:80 10.191.30.22:80 } monitor mon_web
create ltm virtual vs_web destination 10.191.20.100:80 ip-protocol tcp profiles add { http } pool pool_web source-address-translation { type automap }
show cm sync-status
run cm config-sync to-group dg_web
save sys config
quit
```

（4 秒ほど待つ）

確認：

```
[root@bigip2] config # tmsh list ltm virtual vs_web
[root@bigip2] config # tmsh show cm sync-status
[root@bigip1] config # tmsh show ltm pool pool_web members
WEB1# ping -c 2 10.191.30.1
```

4. PA1：宛先 NAT dnat-vip とセキュリティポリシー allow-vip-in

PA1：

```
configure
set address vip-public ip-netmask 203.0.113.12/32
set address vip-dmz ip-netmask 10.191.20.100/32
set rulebase nat rules dnat-vip from untrust to untrust source any destination vip-public service service-http destination-translation translated-address vip-dmz
set rulebase security rules allow-vip-in from untrust to dmz source any destination vip-public application web-browsing service application-default action allow
commit
exit
```

確認：

```
EXT-CL# curl http://203.0.113.12/
EXT-CL# curl http://203.0.113.12/
[root@bigip1] config # tmsh show sys connection
```

5. フェイルオーバー：BIGIP1 を Standby に → BIGIP2 が受ける

BIGIP1：

```
tmsh run sys failover standby
```

（2 秒ほど待つ）

確認：

```
[root@bigip2] config # tmsh show sys failover
EXT-CL# curl http://203.0.113.12/
[root@bigip2] config # tmsh show sys connection
WEB2# ping -c 2 10.191.30.1
```

考え方：冗長化した BIG-IP は、デバイストラスト（信頼）→ デバイスグループ（Sync-Failover）→ 同期 の順で組みます。同期されるのは LTM の設定と Floating Self IP で、VLAN や Floating でない Self IP は機器ごとに入れます。仮想アドレスと Floating Self IP は traffic-group-1 に入り、Active の機器だけが受けます。設定を変えたら、変えた機器からグループに同期します。

<!--SEC a192-->
## 解答例 お題 192〜194 障害対応（BIG-IP と Palo Alto 編）

| 件 | 原因 | 直し方 |
| --- | --- | --- |
| 192-1 | モニター mon_web の Receive String を Welcome にした。サーバーの応答（HTTP/1.1 200 OK … OK）に Welcome がないので、2 台とも down（No members available） | modify ltm monitor http mon_web recv "200 OK" → save sys config |
| 192-2 | WEB2 のメンバーを 10.188.20.12:8080 で入れ直した。httpd は 80 番なのでモニターで down になり、WEB1 だけに振られる | members delete { 10.188.20.12:8080 } → members add { 10.188.20.12:80 } → save sys config |
| 192-3 | vs_web_https の SNAT を none にした。サーバーは利用者（10.188.10.21）に直接返そうとして CORE に送り、BIG-IP に戻らない（BIG-IP は RST） | modify ltm virtual vs_web_https source-address-translation { type automap } → save sys config |
| 193-1 | block-untrust（untrust → any を拒否）をいちばん上に入れた。公開の HTTP も先に block-untrust に一致して拒否される | move rulebase security rules block-untrust bottom（allow-web-in より下へ）→ commit |
| 193-2 | snat-out の source を 10.190.100.0/24 にした。社内（10.190.10.x）は NAT されずに出ていき、インターネット側から戻れない | set rulebase nat rules snat-out source 10.190.10.0/24（古い source は delete）→ commit |
| 193-3 | allow-admin-ssh は画面（候補）で作り直したが Commit していない。動いている設定には allow-admin-ssh がなく、interzone-default で拒否 | 内容を確かめて commit（画面なら Commit ボタン） |
| 194-1 | BIGIP2 の VLAN internal を 1.4 にしていた（1.2 につながっている）。VLAN は同期されないので BIGIP2 だけおかしく、Active になるとメンバーに届かない | BIGIP2：modify net vlan internal interfaces replace-all-with { 1.2 { untagged } } → save sys config |
| 194-2 | WEB1 の無効化を Standby の BIGIP2 でしただけで同期していない。Active の BIGIP1 は WEB1 に振り続けている（Changes Pending） | BIGIP2 から run cm config-sync to-group dg_web（または BIGIP1 で無効にして同期） |
| 194-3 | allow-vip-in の宛先を vip-dmz（変換後 10.191.20.100）にした。ポリシーの宛先は変換前で見るので一致せず、interzone-default（ログなし）で拒否 | set rulebase security rules allow-vip-in destination vip-public（古い destination は delete）→ commit |
