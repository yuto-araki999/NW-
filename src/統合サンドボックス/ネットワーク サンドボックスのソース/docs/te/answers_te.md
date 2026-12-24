## お題 253 本社と支店から SaaS の見え方を Cisco ThousandEyes で測る（Enterprise Agent・テスト・Path Visualization・アラート）

出力はシミュレーターのものです（トークン・時刻・応答時間はラボ用の値です）。ThousandEyes の設定は、TE をクリックして右の画面で行います。

### 1. Enterprise Agent を入れる

TE の Agent Settings > Enterprise Agents > + Add New Enterprise Agent（Linux Package）に、トークンと 3 行のコマンドが出ています。TE-AGT-HQ で：

```
[root@te-agt-hq ~]# curl -Os https://downloads.thousandeyes.com/agent/install_thousandeyes.sh
[root@te-agt-hq ~]# ./install_thousandeyes.sh -b te7q2m9x4k8w3v6b1n5c0z8l2p7r4t9a
-bash: ./install_thousandeyes.sh: Permission denied
[root@te-agt-hq ~]# chmod +x install_thousandeyes.sh
[root@te-agt-hq ~]# sudo ./install_thousandeyes.sh -b te7q2m9x4k8w3v6b1n5c0z8l2p7r4t9a
========================== Welcome to ThousandEyes ============================
[ OK ] checking installation privileges
（シミュレーター）[ OK ] checking operating system
（シミュレーター）[ OK ] installing package te-agent 1.181.0
Created symlink /etc/systemd/system/multi-user.target.wants/te-agent.service → /usr/lib/systemd/system/te-agent.service.
（シミュレーター）[ OK ] starting te-agent
[root@te-agt-hq ~]# systemctl status te-agent
● te-agent.service - ThousandEyes Agent
     Loaded: loaded (/usr/lib/systemd/system/te-agent.service; enabled; preset: disabled)
     Active: active (running) since Thu 2026-12-24 08:47:15 JST; 0s ago
[root@te-agt-hq ~]# cat /etc/te-agent.cfg
log-path=/var/log
account-token=te7q2m9x4k8w3v6b1n5c0z8l2p7r4t9a
```

TE-AGT-BR でも同じ 3 行を打ちます。TE の Agent Settings に te-agt-hq（10.253.10.21）と te-agt-br（10.253.20.21）が Online で出ます。

### 2. テストを作る

Test Settings > Add New Test で 2 つ作ります（Alerts のチェックは初めのまま）。

| Test Name | Test Type | URL／Target | Interval | Agents | Alerts |
| --- | --- | --- | --- | --- | --- |
| SaaS-App | HTTP Server | https://app.saas.example/login | 2 分 | te-agt-hq・te-agt-br・Tokyo, Japan | Default HTTP Server Alert Rule 2.0・Default Network Alert Rule 2.0 |
| SaaS-Net | Agent to Server | app.saas.example・Port 443 | 2 分 | te-agt-hq・te-agt-br | Default Network Alert Rule 2.0 |

### 3. Views と Path Visualization

```
SaaS-App（HTTP Server：https://app.saas.example/login）
Agent        | Availability | Response Code | Response Time
te-agt-hq    | 100%         | 200           | 72 ms
te-agt-br    | 100%         | 200           | 80 ms
Tokyo, Japan | 100%         | 200           | 64 ms

Path Visualization（SaaS-Net）
te-agt-hq：TE-AGT-HQ → HQ-RT（10.253.10.1） → INET（203.0.113.1） → SAAS（198.51.100.80） → 198.51.100.80:443
te-agt-br：TE-AGT-BR → BR-RT（10.253.20.1） → HQ-RT（172.16.253.1） → INET（203.0.113.1） → SAAS（198.51.100.80） → 198.51.100.80:443
```

支店のエージェントは、BR-RT から HQ-RT を通ってインターネットへ出ているのがわかります。Alerts の Active Alerts には何もありません。TE-AGT-HQ から `curl -s https://app.saas.example/login` を打つと、Sign in のページが返ります。

### 4. アラート（故障試験を兼ねる）

SAAS の電源を切ると、SaaS-App は 3 か所とも Availability 0%、SaaS-Net は Loss 100% になり、Active Alerts に Default HTTP Server Alert Rule 2.0（SaaS-App）と Default Network Alert Rule 2.0（SaaS-App・SaaS-Net）が出ます。電源を入れると、結果は 100% に戻り、アラートは消えます。

TE-AGT-HQ で `systemctl stop te-agent` を打つと、Agent Settings で te-agt-hq が Offline になり、Views の te-agt-hq の行は（データなし）になります。ほかの場所の結果は 100% のままです。`systemctl start te-agent` で Online に戻ります。

### 考えてみよう（答えの例）

1. 悪いところを見分けるためです。Cloud Agent（インターネット側）から 100% で、社内のエージェントだけ悪いなら社内のネットワーク、全部の場所で悪いなら SaaS かテストの設定、と分けられます
2. ネットワーク（TCP 443 まで）は届いているので、アプリの側を疑います。URL のまちがい（404）、証明書、サーバーのアプリが止まっている、などです。Views の Response Code と Error を見ます
3. エージェントが自分から外（ThousandEyes のクラウド）へつなぎ、指示も結果もその通信でやり取りするからです。返事は、行きの通信の戻りとして入ってきます（NAT やステートフルなファイアウォールはこれを通します）
4. 一時的な揺れ（1 回だけの遅れや、1 か所だけの不調）で知らせると、まちがいのアラートが増え、本当のアラートが見落とされやすくなるからです

### 変更課題

Alerts で「SaaS-Down」（Web - HTTP Server：Error type is Any）を保存し、Test Settings で SaaS-App を編集して Alerts の SaaS-Down に チェックを入れて Save Changes。SAAS の電源を切ると、Active Alerts に SaaS-Down（SaaS-App）が出ます。SaaS-Net には付けていないので、SaaS-Net には SaaS-Down は出ません。

## お題 254 障害対応 ThousandEyes

### 254-1 本社のエージェントだけ Offline になった

原因：HQ-RT の LAN-IN（Gi0/1 の in）が、DNS と SaaS（198.51.100.0/24）への通信だけを許していて、エージェントが c1.thousandeyes.com（192.0.2.60）の TCP 443 につなげない。

```
[root@te-agt-hq ~]# curl -v --max-time 5 https://c1.thousandeyes.com
*   Trying 192.0.2.60:443...
curl: (7) Failed to connect to c1.thousandeyes.com port 443 after 2 ms: No route to host
HQ-RT#show access-lists LAN-IN
Extended IP access list LAN-IN
    10 permit udp 10.253.10.0 0.0.0.255 host 192.0.2.53 eq domain (2 matches)
    20 permit tcp 10.253.10.0 0.0.0.255 host 192.0.2.53 eq domain
    30 permit tcp 10.253.10.0 0.0.0.255 198.51.100.0 0.0.0.255 eq 443
    40 permit tcp 10.253.10.0 0.0.0.255 198.51.100.0 0.0.0.255 eq www
    50 permit icmp 10.253.10.0 0.0.0.255 any
```

直す：

```
HQ-RT(config)#ip access-list extended LAN-IN
HQ-RT(config-ext-nacl)#permit tcp 10.253.10.0 0.0.0.255 host 192.0.2.60 eq 443
```

te-agt-hq が Online に戻り、SaaS-App の te-agt-hq の行が 100% になります。PC01 から SaaS が使えたのは、SaaS への 443 は許していたからです。実機では、ThousandEyes の文書（Firewall Configuration for Enterprise Agents）にある宛先をすべて許します。

### 254-2 支店のエージェントが Agent Settings に出てこない

原因：TE-AGT-BR の /etc/te-agent.cfg の account-token が、このアカウント グループのトークンではない。

```
[root@te-agt-br ~]# cat /var/log/agent/te-agent.log
2026-12-24 08:48:04 te-agent started (version 1.181.0)
2026-12-24 08:48:04 （シミュレーター）ERROR: account token is not valid for any account group
[root@te-agt-br ~]# cat /etc/te-agent.cfg
log-path=/var/log
account-token=tz4k8m1q7w2e9r5t3y6u0i8o4p2a7s1d
```

直す：Agent Settings > + Add New Enterprise Agent のトークンに書きかえて、te-agent を再起動します（インストールの 3 行を正しいトークンで打ち直してもかまいません）。

```
[root@te-agt-br ~]# sed -i 's/^account-token=.*/account-token=te7q2m9x4k8w3v6b1n5c0z8l2p7r4t9a/' /etc/te-agent.cfg
[root@te-agt-br ~]# systemctl restart te-agent
```

te-agt-br が Online で出たら、Test Settings で SaaS-App と SaaS-Net の Agents に te-agt-br を足します。実機で、一度ほかのアカウント グループに登録できてしまったエージェントは、リセットしてから新しいトークンで入れ直します。

### 254-3 支店からだけ SaaS-App が 0% になる

原因：HQ-RT の BR-IN（Gi0/2 の in）に、前に入れた「支店から 198.51.100.0/24 の 443 を止める」行が残っている。

```
te-agt-br | 0% | — | — | Connect：タイムアウト（198.51.100.80:443 に届かない）
Path Visualization：TE-AGT-BR → BR-RT（10.253.20.1） → HQ-RT（172.16.253.1） ✕ ここで止まった
HQ-RT#show access-lists BR-IN
Extended IP access list BR-IN
    10 deny tcp 10.253.20.0 0.0.0.255 198.51.100.0 0.0.0.255 eq 443
    20 permit ip any any (6 matches)
```

直す：

```
HQ-RT(config)#ip access-list extended BR-IN
HQ-RT(config-ext-nacl)#no deny tcp 10.253.20.0 0.0.0.255 198.51.100.0 0.0.0.255 eq 443
```

te-agt-br の SaaS-App が 100%、SaaS-Net が Loss 0% になり、アラートも消えます。Path Visualization で止まる場所（HQ-RT）がわかったので、HQ-RT の ACL を見る、と早く進めます。エージェント自身は c1.thousandeyes.com に届くので、Online のままでした。

### 254-4 SaaS が止まったのにアラートが出ない

原因：SaaS-App と SaaS-Net の Alerts のチェックが全部外れていて、アラート ルールが働いていない（Alert Rules の Tests の欄が（なし））。

直す：Test Settings で SaaS-App を編集し、Alerts の Default HTTP Server Alert Rule 2.0 と Default Network Alert Rule 2.0 にチェックを入れて Save Changes。SaaS-Net は Default Network Alert Rule 2.0。Active Alerts にアラートが出ます。SAAS の電源を入れると、結果は 100% に戻り、アラートは消えます。

### 254-5 どこからでも SaaS-App が 0% になる

原因：SaaS-App の URL が https://app.saas.example/logn（つづりのまちがい）で、3 か所とも Response Code 404。

```
te-agt-hq    | 0% | 404 | 72 ms | HTTP：応答コード 404
te-agt-br    | 0% | 404 | 80 ms | HTTP：応答コード 404
Tokyo, Japan | 0% | 404 | 64 ms | HTTP：応答コード 404
```

直す：Test Settings で SaaS-App の URL を https://app.saas.example/login にして Save Changes。3 か所とも 100% になります。全部の場所で同じ 404 で、ネットワーク（SaaS-Net）は Loss 0% なので、ネットワークではなくテストの設定かアプリを疑う、と考えます。
