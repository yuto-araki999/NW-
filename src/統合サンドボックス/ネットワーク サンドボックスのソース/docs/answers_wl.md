<!--SEC a179-->
## 解答例 お題 179 無線 LAN の基本

1. ACC-1F：AP のポートを VLAN 11 に

ACC-1F：

```
enable
configure terminal
interface range GigabitEthernet1/0/1 - 2
description AP
switchport mode access
switchport access vlan 11
spanning-tree portfast
end
```

確認：

```
ACC-1F# show running-config interface GigabitEthernet1/0/2
```

2. CORE：AP 用の DHCP に option 43（WLC1 10.179.10.5）

CORE：

```
enable
configure terminal
ip dhcp pool AP-POOL
option 43 hex f104.0ab3.0a05
end
```

（10 秒ほど待つ）

確認：

```
CORE# show ip dhcp binding
```

3. WLC1：管理インターフェース → AP が登録される。AP の名前を変える

WLC1：

```
enable
configure terminal
wireless management interface Vlan10
end
```

WLC1：

```
ap name AP00A2.EE7B.48C5 name AP-1F-01
ap name AP00A2.EE41.3204 name AP-1F-02
```

確認：

```
WLC1# show ap summary
WLC1# show wireless interface summary
```

4. WLC1：WLAN・ポリシープロファイル・ポリシータグ・AP のタグ

WLC1：

```
configure terminal
wlan STAFF 1 MINATO-STAFF
no security wpa akm dot1x
security wpa akm psk
security wpa psk set-key ascii 0 Minato#Staff179
no shutdown
exit
wireless profile policy PP-STAFF
vlan 20
no shutdown
exit
wireless tag policy PT-HQ
wlan STAFF policy PP-STAFF
exit
ap 00a2.ee7b.48c5
policy-tag PT-HQ
exit
ap 00a2.ee41.3204
policy-tag PT-HQ
end
```

確認：

```
WLC1# show wlan summary
WLC1# show ap tag summary
WLC1# show wireless tag policy detailed PT-HQ
```

5. NOTE1・NOTE2 を MINATO-STAFF につなぐ

画面：NOTE1 の Wi-Fi で MINATO-STAFF を選び、キー Minato#Staff179 で接続

画面：NOTE2 も同じ

（3 秒ほど待つ）

確認：

```
NOTE1 C:\> ipconfig
NOTE1 C:\> ping 10.179.100.10
NOTE2 C:\> netsh wlan show interfaces
WLC1# show wireless client summary
```

考え方：AP は「アドレスを取る → WLC を見つける（option 43・同じサブネット・primary-base）→ 管理インターフェースに CAPWAP で登録 → タグに従って SSID を出す」の順に動きます。止まったら、どの段で止まったかを AP の画面（理由）と show ap summary で見分けます。WLAN・ポリシープロファイル・ポリシータグ・AP のタグの 4 つがそろってはじめて、決めた VLAN に端末が入ります。画面なら、WLC1 を選んで「ワイヤレス」の欄（全般・WLAN・ポリシープロファイル・ポリシータグ・AP のタグ）で同じ設定ができます。

<!--SEC a180-->
## 解答例 お題 180 社員とゲストの SSID

1. CORE：ゲストの VLAN 30・DHCP・ACL、WLC へのトランクに 30

CORE：

```
enable
configure terminal
vlan 30
name GUEST
exit
ip access-list extended GUEST-IN
permit udp any any eq bootps
deny ip any 10.0.0.0 0.255.255.255
permit ip any any
exit
interface Vlan30
ip address 10.180.30.1 255.255.255.0
ip access-group GUEST-IN in
no shutdown
exit
ip dhcp excluded-address 10.180.30.1 10.180.30.10
ip dhcp pool GUEST-POOL
network 10.180.30.0 255.255.255.0
default-router 10.180.30.1
exit
interface GigabitEthernet1/0/1
switchport trunk allowed vlan add 30
end
```

確認：

```
CORE# show ip interface brief | include Vlan30
CORE# show access-lists GUEST-IN
```

2. WLC1：VLAN 30 とトランク

WLC1：

```
enable
configure terminal
vlan 30
name GUEST
exit
interface TenGigabitEthernet0/0/0
switchport trunk allowed vlan add 30
end
```

確認：

```
WLC1# show interfaces trunk
```

3. WLC1：ゲストの WLAN（オープン）とポリシープロファイル、PT-HQ に追加

WLC1：

```
configure terminal
wlan GUEST 2 MINATO-GUEST
no security wpa akm dot1x
no security wpa wpa2 ciphers aes
no security wpa wpa2
no security wpa
no shutdown
exit
wireless profile policy PP-GUEST
vlan 30
no shutdown
exit
wireless tag policy PT-HQ
wlan GUEST policy PP-GUEST
end
```

確認：

```
WLC1# show wlan summary
WLC1# show wireless tag policy detailed PT-HQ
```

4. GUEST1 をつないで確かめる

画面：GUEST1 の Wi-Fi で MINATO-GUEST（オープン）に接続

（3 秒ほど待つ）

確認：

```
GUEST1 C:\> ipconfig
GUEST1 C:\> ping 198.51.100.10
GUEST1 C:\> ping 10.180.100.10
NOTE1 C:\> ping 198.51.100.10
NOTE1 C:\> ping 10.180.100.10
WLC1# show wireless client summary
```

考え方：SSID を分けるのは入口だけで、本当に分けるのは VLAN です。ローカルモードでは端末の通信は WLC から出るので、WLC にその VLAN があり、上のトランクで通っていること。ゲストを社内に入れない仕切りは、ゲストの VLAN の出口（CORE の SVI）の ACL で作ります。

<!--SEC a181-->
## 解答例 お題 181 802.1X と ISE

1. WLC1：RADIUS（ISE1）と 802.1X の認証リスト

WLC1：

```
enable
configure terminal
aaa new-model
radius server ISE1
address ipv4 10.181.100.20 auth-port 1812 acct-port 1813
key Minato#Rad181
exit
aaa group server radius ISE-GRP
server name ISE1
exit
aaa authentication dot1x WLAN-DOT1X group ISE-GRP
end
```

確認：

```
WLC1# show running-config | include aaa|radius
```

2. ISE1：ネットワークデバイス・ユーザー・認可プロファイル・認可ルール

画面：ISE1 の画面で WLC1（10.181.10.5・Minato#Rad181）、sales01（SALES）・dev01（DEV）、WL-SALES（VLAN SALES）・WL-DEV（VLAN DEV）、ルール 2 つ

3. WLC1：VLAN 40・50、WLAN CORP（802.1X）と PP-CORP（aaa-override）

WLC1：

```
configure terminal
vlan 40
name SALES
exit
vlan 50
name DEV
exit
wlan CORP 3 MINATO-CORP
security dot1x authentication-list WLAN-DOT1X
no shutdown
exit
wireless profile policy PP-CORP
vlan 40
aaa-override
no shutdown
exit
wireless tag policy PT-HQ
wlan CORP policy PP-CORP
end
```

確認：

```
WLC1# show wlan summary
WLC1# show wireless profile policy detailed PP-CORP
WLC1# show vlan brief
```

4. SALES1（sales01）と DEV1（dev01）をつなぐ

画面：SALES1 の Wi-Fi で MINATO-CORP を選び、sales01／Minato#Sales1

画面：DEV1 は dev01／Minato#Dev01

（3 秒ほど待つ）

確認：

```
SALES1 C:\> ipconfig
SALES1 C:\> ping 10.181.100.10
DEV1 C:\> ipconfig
DEV1 C:\> netsh wlan show interfaces
WLC1# show wireless client mac-address 8c8d.288d.4312 detail
```

5. パスワードを間違えるとつながらない

画面：DEV1 でパスワードを間違えて接続し直す

（1 秒ほど待つ）

確認：

```
DEV1 C:\> netsh wlan show interfaces
WLC1# show wireless client summary
```

6. 正しいパスワードに戻す

画面：DEV1 を正しいパスワードで接続し直す

（3 秒ほど待つ）

確認：

```
DEV1 C:\> ipconfig
WLC1# show wireless client summary
```

考え方：802.1X では、WLC は「認証する人（ISE）に聞く係」です。WLC の認証リスト → サーバーグループ → RADIUS サーバー（鍵）とたどり、ISE は登録したネットワークデバイス（鍵）からの問い合わせにだけ答えます。ISE が返す VLAN を使うのは WLC のポリシープロファイルの aaa-override です。ISE の設定は、ISE1 をダブルクリックして画面で入れます（解答例のコマンドは同じ内容を入れたもの）。

<!--SEC a182-->
## 解答例 お題 182 拠点の FlexConnect

1. BR-SW：AP のポートをトランク（ネイティブ VLAN 110）→ AP が本社の WLC1 に登録

BR-SW：

```
enable
configure terminal
interface range FastEthernet0/1 - 2
description AP
switchport mode trunk
switchport trunk native vlan 110
switchport trunk allowed vlan 110,120
end
```

（10 秒ほど待つ）

確認：

```
BR-RTR# show ip dhcp binding
WLC1# show ap summary
```

2. WLC1：Flex プロファイル・サイトタグ・ポリシープロファイル・ポリシータグ

WLC1：

```
enable
configure terminal
wireless profile flex FP-BRANCH
native-vlan-id 110
vlan-name BR-STAFF
vlan-id 120
exit
exit
wireless tag site ST-BRANCH
flex-profile FP-BRANCH
no local-site
exit
wireless profile policy PP-BR-STAFF
no central switching
no central dhcp
no central association
vlan BR-STAFF
no shutdown
exit
wireless tag policy PT-BRANCH
wlan STAFF policy PP-BR-STAFF
exit
ap 00a2.ee66.4765
policy-tag PT-BRANCH
site-tag ST-BRANCH
exit
ap 00a2.eeed.b1a4
policy-tag PT-BRANCH
site-tag ST-BRANCH
end
```

確認：

```
WLC1# show ap tag summary
WLC1# show ap name AP-BR-01 config general
WLC1# show wireless profile flex detailed FP-BRANCH
WLC1# show ap name AP-BR-02 tag info
```

3. 拠点の端末をつなぐ（ローカルスイッチング）

画面：NOTE-BR1 で MINATO-STAFF に接続（キー Minato#Staff182）

画面：NOTE-BR2 も同じ

（3 秒ほど待つ）

確認：

```
NOTE-BR1 C:\> ipconfig
NOTE-BR1 C:\> ping 10.182.120.50
NOTE-BR2 C:\> tracert 10.182.100.10
WLC1# show wireless client mac-address 8c8d.2844.60a4 detail
```

考え方：FlexConnect は「AP をどこで動かすか（サイトタグ）」と「どの WLAN を拠点で折り返すか（ポリシープロファイルの no central switching）」の 2 つで決まります。折り返した通信は AP のスイッチのポートから、Flex プロファイルで決めた VLAN のタグを付けて出るので、拠点のスイッチのトランクとそろえます。

<!--SEC a183-->
## 解答例 お題 183 電波の設計とローミング

1. 今の電波を見る（全部 ch36 で混んでいる）

確認：

```
WLC1# show ap dot11 5ghz summary
NOTE2 C:\> ping 10.183.100.10
WLC1# show ap auto-rf dot11 5ghz
```

2. 5 GHz と 2.4 GHz のチャネルと出力を設計どおりに

WLC1：

```
enable
ap name AP-2F-01 dot11 5ghz channel 36
ap name AP-2F-02 dot11 5ghz channel 44
ap name AP-2F-03 dot11 5ghz channel 52
ap name AP-2F-01 dot11 5ghz txpower 2
ap name AP-2F-02 dot11 5ghz txpower 2
ap name AP-2F-03 dot11 5ghz txpower 2
ap name AP-2F-01 dot11 24ghz channel 1
ap name AP-2F-02 dot11 24ghz channel 6
ap name AP-2F-03 dot11 24ghz channel 11
ap name AP-2F-01 dot11 24ghz txpower 3
ap name AP-2F-02 dot11 24ghz txpower 3
ap name AP-2F-03 dot11 24ghz txpower 3
```

確認：

```
WLC1# show ap dot11 5ghz summary
WLC1# show ap dot11 24ghz summary
WLC1# show ap auto-rf dot11 5ghz
```

3. 設置場所を書く

WLC1：

```
ap name AP-2F-01 location 2F-West
ap name AP-2F-02 location 2F-Center
ap name AP-2F-03 location 2F-East
```

確認：

```
WLC1# show ap summary
```

4. 速くなったことを確かめる

確認：

```
NOTE2 C:\> ping 10.183.100.10
NOTE2 C:\> netsh wlan show interfaces
```

5. NOTE1 を AP-2F-03 の近くへ動かす（ローミング）

画面：キャンバスで NOTE1 を AP-2F-03 の下（右端）までドラッグする

確認：

```
WLC1# show wireless client mac-address 8c8d.28f1.9755 detail
NOTE1 C:\> ping 10.183.100.10
```

考え方：AP を近くに並べるほど電波は強くなりますが、同じチャネルだとお互いが邪魔をして遅くなります。チャネルを分け、出力を少し下げて、隣の AP とほどよく重なる（-67〜-72 dBm くらいで乗り換えられる）ように設計します。ふだんは RRM（DCA・TPC）に任せ、固定するのは理由があるときだけです。

<!--SEC a184-->
## 解答例 お題 184〜186 障害対応（無線 LAN 編）

| 件 | 原因 | 直し方 |
| --- | --- | --- |
| 184-1 | ACC-1F の Gi1/0/3 を VLAN 20（社員の有線）にしていた。ACC-1F の上りは VLAN 11 しか通さないので、AP は DHCP が取れず 169.254 のまま WLC を探せない | Gi1/0/3 を switchport access vlan 11 → AP が 10.179.11.x を取り登録 → ap name … name AP-1F-03、ap <新しい AP の MAC> に policy-tag PT-HQ |
| 184-2 | CORE の Vlan11 の入りに ACL AP-IN（DHCP と ICMP だけ許可）を入れた。CAPWAP（UDP 5246・5247）が止まり、AP が WLC から外れた | ip access-list extended AP-IN で no deny ip any any → permit udp any host 10.179.10.5 range 5246 5247 → deny ip any any |
| 184-3 | 交換した AP は MAC が違うので、ap 00a2.ee41.3204 のタグが当たらず default-policy-tag。MINATO-STAFF が default-policy-profile（VLAN 1）で出て、VLAN 1 には DHCP がない | no ap 00a2.ee41.3204 → ap <新しい MAC>（policy-tag PT-HQ）→ ap name <新しい AP の名前> name AP-1F-02 |
| 185-1 | PP-CORP を shutdown にした。WLAN CORP は UP でも、組になるポリシープロファイルが無効なので AP が MINATO-CORP を出さない | wireless profile policy PP-CORP → no shutdown |
| 185-2 | ISE1 の WLC1 の共有シークレットだけ Minato#Rad185 に変えた。WLC1 は古い鍵のまま（Live Logs に 11036） | WLC1 の radius server ISE1 で key Minato#Rad185（または ISE1 を戻す。そろえるのが大事） |
| 185-3 | PP-CORP の aaa-override がない。ISE1 が VLAN DEV を返しても使わず、PP-CORP の VLAN 40 になる | wireless profile policy PP-CORP → aaa-override → DEV1 をつなぎ直す（wireless client mac-address 8c8d.288d.4312 deauthenticate でも） |
| 186-1 | BR-SW の Fa0/1 のトランクを allowed vlan 110 だけにした。AP-BR-01 自身（ネイティブ 110）は登録できるが、端末の VLAN 120 が通らない | interface Fa0/1 → switchport trunk allowed vlan add 120 |
| 186-2 | AP-BR-01・02 の 5 GHz を両方 ch36（2.4 GHz も ch1）に固定した。お互いが強く聞こえて同一チャネル干渉、使用率が 50% を超えて遅い | ap name AP-BR-01 dot11 5ghz channel global（02 も、24ghz も）で RRM に任せる（または 36 と 44 のように別のチャネルに固定） |
| 186-3 | AP-BR-02 の 5 GHz を出力レベル 8（-1 dBm）にし、2.4 GHz を止めた。倉庫まで電波が届かない | ap name AP-BR-02 dot11 5ghz txpower auto → ap name AP-BR-02 no dot11 24ghz shutdown |
