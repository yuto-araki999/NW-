## お題 249 大阪の支店を Cisco Meraki の MX と MS でつくる（ダッシュボード・Auto VPN）

出力はシミュレーターのものです。ダッシュボードの操作は MERAKI をクリックして右に出る画面で行い、機器の状態は MX・MS をクリックして出るローカル ステータス ページで見ます。PC のコマンドは PowerShell です。

### 1. いまと、機器をネットワークに足す

Organization では、Tokyo-HQ の HQ-MX はオンライン、BR-MX と BR-MS は Inventory の Unused（オフライン：ダッシュボードのネットワークに入っていない）です。Inventory で 2 台を Osaka-Branch に［Add to network］します。

- BR-MX はすぐオンラインになります（ローカルの Uplink の設定で、DNS とクラウドに届く）
- BR-MS はオフラインのままです。ローカル ステータス ページの理由は「DNS サーバー（192.0.2.53）に届かない」。BR-MS の管理の IP は 10.249.99.2（ゲートウェイ 10.249.99.1）ですが、Osaka-Branch の VLAN 1 はまだ初めの 192.168.128.0/24 なので、ゲートウェイがありません

### 2. Addressing & VLANs

VLAN 1：Name Default、Subnet 10.249.99.0/24、MX IP 10.249.99.1 →［保存］。BR-MX がこの設定を受け取ると、BR-MS もオンラインになります。続けて VLAN 10：Users、10.249.20.0/24、MX IP 10.249.20.1。

この時点では、PC01 の `ping 10.249.20.1` は届きません（スイッチのポートが初めの Trunk・Native VLAN 1 なので、PC01 は VLAN 1 にいる）。

### 3. Switch ports

BR-MS の Port 1-2、Type Access、VLAN 10 →［保存］。

```
PS C:\Users\admin> ping 10.249.20.1
Reply from 10.249.20.1: bytes=32 time=1ms TTL=255
（略）
PS C:\Users\admin> Test-NetConnection 198.51.100.80 -Port 80
（略）
TcpTestSucceeded : True
```

本社の SRV01（10.249.10.10）には、まだ届きません（VPN がない）。

### 4. Firewall と Site-to-site VPN

Firewall の Outbound rules に Deny・Any・Source `VLAN 10`・Destination `198.51.100.66`・Dst port Any を足します。

Site-to-site VPN：Type Spoke、Hubs Tokyo-HQ →［保存］。VPN status は Connected になりますが、Osaka-Branch の VPN サブネットは（なし）で、PC01 から本社にはまだ届きません。Local networks の VLAN 10（Users）の Use VPN を Yes →［保存］。

```
PS C:\Users\admin> ping 10.249.10.10
Reply from 10.249.10.10: bytes=32 time=1ms TTL=126
（略）
PS C:\Users\admin> tracert -d 10.249.10.10

  1    1 ms    <1 ms    <1 ms  10.249.20.1
  2    1 ms    <1 ms    <1 ms  172.31.1.1
  3    1 ms    <1 ms    <1 ms  10.249.10.10

PS C:\Users\admin> Test-NetConnection 10.249.10.10 -Port 22
（略）
TcpTestSucceeded : True
PS C:\Users\admin> Test-NetConnection 198.51.100.66 -Port 443
WARNING: TCP connect to (198.51.100.66 : 443) failed
（略）
TcpTestSucceeded : False
```

tracert の 2 つ目（172.31.1.1）は、このラボで Auto VPN のトンネルを表す GRE のアドレスです（実機では出ません）。VPN status は「Osaka-Branch ⇄ Tokyo-HQ：Connected」、VPN サブネットは 10.249.20.0/24 と 10.249.10.0/24。PC02 も同じように届きます。

（シミュレーター）ラボの中のようすを、MX の CLI で見られます（実機の MX に CLI はありません）：

```
BR-MX#show ip route static
S*    0.0.0.0/0 [1/0] via 203.0.113.5
S        10.249.10.0/24 is directly connected, Tunnel1
HQ-MX#show ip route static
S*    0.0.0.0/0 [1/0] via 203.0.113.1
S        10.249.20.0/24 is directly connected, Tunnel1
```

Event log には、機器を足したこと・オンラインになったこと・保存した設定が並びます。

### 5. 故障試験（支店の回線が切れる）

INET の Gi0/1（支店側）を shutdown にすると、BR-MX と BR-MS はオフライン（クラウドに届かない）、VPN status は Not connected、PC01 から本社に届きません。no shutdown で戻すと、オンラインに戻り、本社に届きます。

### 考えてみよう（答えの例）

1. 機器がインターネットに出られれば、機器のほうからクラウドにつなぎに行くからです（クラウドから機器へ入る通信はいらない）。会社の FW では、機器からクラウドへの通信（DNS・NTP・TCP 443 など。Help › Firewall info に出る宛先とポート）を外向きに許します
2. 使えます。オフラインのあいだも、機器は最後に受け取った設定のまま動きます。ただし、ダッシュボードで変えた設定は届かず、状態も見えません
3. 各 MX がクラウドの VPN レジストリに自分の WAN の IP を知らせ、相手の IP を教えてもらうからです。WAN の IP が変わっても、手で直す必要がありません
4. スイッチの管理のための VLAN で、本社から使う必要がないからです。VPN に入れるのは、相手と通信するサブネットだけにします（入れるほど、相手に見える範囲が広がります）

### 変更課題

Addressing & VLANs に VLAN 30：Guest、10.249.30.0/24、MX IP 10.249.30.1（Use VPN は No のまま）。Switch ports で Port 2 を Access VLAN 30。Firewall に Deny・Any・Source `VLAN 30`・Destination `10.249.20.0/24`。PC02 は：

```
PS C:\Users\admin> Remove-NetIPAddress -InterfaceAlias Ethernet -Confirm:$false
PS C:\Users\admin> Remove-NetRoute -InterfaceAlias Ethernet -DestinationPrefix 0.0.0.0/0 -Confirm:$false
PS C:\Users\admin> New-NetIPAddress -InterfaceAlias Ethernet -IPAddress 10.249.30.22 -PrefixLength 24 -DefaultGateway 10.249.30.1
```

PC02 は `ping 10.249.30.1` とインターネット（198.51.100.80 の 80）に届き、`ping 10.249.20.21` は「Reply from 10.249.30.1: Destination host unreachable.」（Firewall で止まる）、`ping 10.249.10.10` は届きません（VLAN 30 は VPN に入っていない）。

## お題 250 障害対応 Meraki

### 250-1 ダッシュボードで足したルールが効かない（BR-MX がオフライン）

原因：BR-MX のローカルの Uplink の DNS が 10.249.10.53（本社の社内の DNS）。本社の DNS は VPN の先にあり、VPN はクラウドにつながってからできるので、BR-MX はクラウドの名前を引けずオフラインになった。オフラインのあいだに足したルールは BR-MX に届いていない（PC01 からニュースのサイトに `TcpTestSucceeded : True`）。

直す：BR-MX のローカル ステータス ページで DNS を 192.0.2.53 にして保存。BR-MX はオンラインになり、ルールが届いて、ニュースのサイトは False、本社には届く。報告：機器の DNS は、VPN がなくても届く DNS にする。

### 250-2 支店から本社のサーバーにつながらない

原因：Osaka-Branch の VLAN 10（Users）の Use VPN が No。VPN status は Connected だが、支店の VPN サブネットが（なし）で、本社へのルートがない。

直す：Site-to-site VPN の Local networks で VLAN 10 の Use VPN を Yes。PC01 から `ping 10.249.10.10` が届く。

### 250-3 PC01 だけ、どこにもつながらない

原因：BR-MS のポート 1 が Access VLAN 1（ポート 2 は VLAN 10）。PC01 は VLAN 1（10.249.99.0/24）にいて、ゲートウェイ 10.249.20.1 に届かない。

```
BR-MS#show vlan brief
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/1
10   Users                            active    Fa0/2
```

（`show vlan brief` はラボの中のようすを見るためのもの。実機ではダッシュボードの Switch ports で見ます。）直す：Switch ports で Port 1 を Access VLAN 10。PC01 がゲートウェイと本社に届く。

### 250-4 スイッチの設定が出てこない、PC がつながらない

原因：BR-MS が Tokyo-HQ のネットワークに入っていた（オンラインだが、受け取っているのは Tokyo-HQ の設定。ポートは初めの Trunk・Native VLAN 1 のまま）。Osaka-Branch の Switch ports には出てこない。

直す：Inventory で BR-MS を［Remove from network］→ Osaka-Branch に［Add to network］→ Switch ports で Port 1-2 を Access VLAN 10。PC01 がゲートウェイと本社に届く。報告：claim するときはネットワークを確かめる。

### 250-5 支店から本社のサーバーにだけつながらない（アドレスを変えたあと）

原因：支店の VLAN 10 を本社と同じ 10.249.10.0/24 にしたため、Auto VPN でサブネットが重なった（VPN status に Subnet conflict：10.249.10.0/24）。PC01（10.249.10.21）から見ると 10.249.10.10 は自分と同じサブネットなので、VPN に送らず支店の中で探して、届かない。

直す：Addressing & VLANs で VLAN 10 を 10.249.20.0/24（MX IP 10.249.20.1）に戻し、PC01・PC02 の IP も 10.249.20.21・10.249.20.22（ゲートウェイ 10.249.20.1）に直す（`Remove-NetIPAddress`・`Remove-NetRoute`・`New-NetIPAddress`）。Subnet conflict が消え、本社に届く。報告：拠点ごとにサブネットを分ける。
