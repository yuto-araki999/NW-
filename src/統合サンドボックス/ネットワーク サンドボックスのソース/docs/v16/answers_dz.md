## 解答例 お題 215 L2 アクセスと L3 アクセス

### 比べた結果

| 観点 | A 案（L2 アクセス） | B 案（L3 アクセス） |
| --- | --- | --- |
| ふだんのアップリンクの使い方 | 2 本のうち 1 本は STP で止まっている（Gi0/2 が Altn BLK）。通信は A-CORE1 にだけ集まる | 2 本とも使う（OSPF の等コストの経路が 2 本） |
| アップリンクが 1 本切れたとき | 止まっていたほうが Root FWD になって続く | 経路が 1 本になって続く |
| コアが 1 台止まったとき | HSRP の Active が A-CORE2 に移って続く（PC の最初の中継が 10.215.10.3 に） | 残ったコアの経路で続く。PC の最初の中継（10.215.11.1）は変わらない |
| 同じセグメントを 2 台のアクセスに置けるか | できる（PC-A1 と PC-A2 は同じ VLAN 10） | できない（B-ACC1 は VLAN 11、B-ACC2 は VLAN 12。アクセスごとに別のサブネット） |
| ループ（STP）の心配 | ある。配線のまちがいや設定のまちがいで、VLAN 全体が止まることがある | アクセスとコアの間には L2 のループがない（STP はアクセスの中だけ） |
| アクセススイッチに要る機能 | L2 だけでよい（安い） | L3（SVI と OSPF）が要る。機種とライセンスを確かめる |
| アドレスの設計 | VLAN ごとに 1 つ | アクセスごとにユーザーのサブネット、アップリンクごとに /30 が要る（数が多い） |

本物での切りかえの時間のめやす：アップリンクが切れたときは、Rapid PVST+ も OSPF も、ポートのダウンをすぐに知るので 1 秒もかからないことが多いです。コアが止まったとき、A 案は HSRP の初期設定（hello 3 秒・hold 10 秒）だと最大 10 秒ほどかかります（タイマーを短くして縮められます）。B 案は、アクセスから見るとポートがダウンするので、すぐに切りかわります。

### 実験の出力（おもなところ）

ふだん（A-ACC1 と A-CORE1）：

```
A-ACC1#show spanning-tree vlan 10 | begin Interface
Interface           Role Sts Cost      Prio.Nbr Type
------------------- ---- --- --------- -------- --------------------------------
Fa0/1               Desg FWD 19        128.1    P2p Edge
Gi0/1               Root FWD 4         128.9    P2p
Gi0/2               Altn BLK 4         128.10   P2p

A-CORE1#show standby brief
                     P indicates configured to preempt.
                     |
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Vl10        10   110 P Active  local           10.215.10.3     10.215.10.1
```

ふだん（B-ACC1）：

```
B-ACC1#show ip route 10.215.201.0
Routing entry for 10.215.201.0/24
  Known via "ospf 1", distance 110, metric 3
  Routing Descriptor Blocks:
  * 10.215.2.2, via GigabitEthernet2/0/1
      Route metric is 3, traffic share count is 1
    10.215.2.6, via GigabitEthernet2/0/2
      Route metric is 3, traffic share count is 1
```

A-CORE1 の電源を切ったあと（A-CORE2 と PC-A1）：

```
A-CORE2#show standby brief
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Vl10        10   100 P Active  local           unknown         10.215.10.1

C:\>tracert 10.215.200.10
  1   0 ms      0 ms      1 ms      10.215.10.3
  2   0 ms      0 ms      1 ms      10.215.1.6
  3   0 ms      0 ms      1 ms      10.215.200.10
```

B-ACC1 の Gi2/0/1 を止めたあと：

```
B-ACC1#show ip route 10.215.201.0
Routing entry for 10.215.201.0/24
  Known via "ospf 1", distance 110, metric 3
  Routing Descriptor Blocks:
  * 10.215.2.6, via GigabitEthernet2/0/2
      Route metric is 3, traffic share count is 1
```

### 設計判断の記録（例）

| 項目 | 書いたこと |
| --- | --- |
| 決めたこと | アクセス層は L3 アクセス（B 案）で作る |
| 背景と要件 | コア 1 台・アップリンク 1 本が止まっても続けること。来年の無線 LAN で「どこでも同じセグメント」の話がある |
| 比べた案 | A 案：L2 アクセス（STP と HSRP）／B 案：L3 アクセス（OSPF の等コスト） |
| 決めた理由 | 障害のとき：どちらも続くが、B 案は切りかわりが速く、止まる範囲がアクセス 1 台に収まる。ふだん：B 案はアップリンクを 2 本とも使う。ループ：B 案はコアとの間に L2 のループがない |
| 選ばなかった案と理由 | A 案は、ふだん片方のアップリンクが遊び、ループや設定ミスで VLAN 全体が止まるおそれがある |
| 受け入れる弱み | 同じセグメントを 2 台のアクセスに置けない。無線は WLC の中央スイッチング（ローカルモード）で、端末の VLAN を WLC 側に出すので、この弱みに当たらない。アクセスに L3 の機能が要り、サブネットの数が増える（アドレスの表で管理する） |
| 見直す条件 | 有線の機器で、同じセグメントでないと動かないもの（古い機器など）が、2 台以上のアクセスにまたがって必要になったとき。運用担当が OSPF を扱えないまま、の状態が続くとき |

要件の「どこでも同じセグメント」は、だれが・なぜ言っているかを聞くのが大事です。無線のためなら、WLC で解決できます（お題 219 の A 案）。有線の機器のためなら A 案、またはオーバーレイ（下の 3）を考えます。

### 考えてみよう の答え（お題 215）

1. B 案（L3 アクセス）にします。アップリンクを全部使え、切りかわりが速く、ループの心配がなく、止まる範囲が小さいからです。ただし、アクセススイッチに L3 の機能が要ることと、サブネットが増えることは受け入れます。
2. PC-A1 の通信は、STP で開いている A-ACC1 → A-CORE1 を通ってから、コアどうしのリンク（Gi1/0/8）を渡って A-CORE2（ゲートウェイ）へ行き、そこから A-RTR に出ます。むだに 1 つ多く中継し、コアどうしのリンクに全部の通信が乗ります。HSRP の Active と STP のルートは、同じコアにそろえます（この検証環境では A-CORE1 にそろえてあります）。
3. その VLAN だけ L2 で 2 台をつなぐ（その部分だけ A 案にする）か、L3 の上に L2 を重ねる仕組み（VXLAN。Cisco では SD-Access のファブリック）を使います。SD-Access は、下はすべて L3 のまま、同じサブネットをどこのスイッチにも出せる仕組みです（お題集「SD-WAN・SD-Access」）。

## 解答例 お題 216 予備回線への切りかえ

### 比べた結果

| 観点 | A 案（フローティングスタティックだけ） | B 案（IP SLA と track） |
| --- | --- | --- |
| 拠点の目の前の回線（BR の Gi0/0）が切れたとき | 切りかわる（ポートがダウンし、本線の経路が消える） | 切りかわる |
| 回線事業者の網の中（NW1 の向こう側）で切れたとき | 切りかわらない。A-BR の Gi0/0 は up のままなので、本線の経路が残り、通信は NW1 で捨てられる | 切りかわる。IP SLA の ping が届かなくなり、track が Down になって本線の経路が消える |
| 本線が直ったとき | 自動で戻る | 自動で戻る（track が Up になる） |
| 設定と運用の手間 | 少ない | 見張り先・ping の送り元・見張り先への /32 の経路を決める。見張り先が止まると切りかわってしまう |
| 本社から拠点への帰りの通信 | 本社のルーターがポートのダウンに気づけないときは、帰りが本線に送られて通らない | 拠点側だけに IP SLA を入れても同じ。本社側にも要る（考えてみよう 2） |

本物での切りかえの時間のめやす：B 案は 5 秒ごとの ping で、1 回届かない（初期設定の待ち時間 5 秒）と track が Down になるので、5〜10 秒ほどで切りかわります。回線が不安定でつながったり切れたりするときは、track に delay up 30 などを付けて、すぐに戻らないようにします。

### 実験の出力（おもなところ）

NW1 の Gi0/1（本社側）を止めたあとの A-BR と PC-A：

```
A-BR#show ip interface brief | include 0/0
GigabitEthernet0/0         10.216.1.2      YES NVRAM  up                    up
A-BR#show ip route static
（Codes の行は省略）
      10.0.0.0/24 is subnetted, 1 subnets
S        10.216.200.0/24 [1/0] via 10.216.1.1

C:\>ping 10.216.200.10
Reply from 10.216.1.1: Destination host unreachable.
Reply from 10.216.1.1: Destination host unreachable.
Reply from 10.216.1.1: Destination host unreachable.
Reply from 10.216.1.1: Destination host unreachable.
```

同じときの B-BR と PC-B：

```
B-BR#show track
Track 1
  IP SLA 1 reachability
  Reachability is Down
    1 change, last change 00:00:13
  Latest operation return code: Timeout
  Tracked by:
    Static IP Routing 0
B-BR#show ip route static
（Codes の行は省略）
      10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
S        10.216.7.2/32 [1/0] via 10.216.5.1
S        10.216.201.0/24 [250/0] via 10.216.6.1

C:\>tracert 10.216.201.10
  1   0 ms      0 ms      1 ms      10.216.11.1
  2   0 ms      0 ms      1 ms      10.216.6.1
  3   0 ms      0 ms      1 ms      10.216.8.2
  4   0 ms      0 ms      1 ms      10.216.201.10
```

B-NW1 の Gi0/1 を戻したあと：

```
B-BR#show track
Track 1
  IP SLA 1 reachability
  Reachability is Up
    2 changes, last change 00:00:12
B-BR#show ip route static
S        10.216.7.2/32 [1/0] via 10.216.5.1
S        10.216.201.0/24 [1/0] via 10.216.5.1
```

### 設計判断の記録（例）

| 項目 | 書いたこと |
| --- | --- |
| 決めたこと | IP SLA と track で本線の向こう側まで見張る（B 案）。拠点と本社の両方に入れる |
| 背景と要件 | 本線のどこで切れても予備に切りかわり、直ったら戻ること。BGP の契約はない |
| 比べた案 | A 案：フローティングスタティックだけ／B 案：IP SLA と track を足す |
| 決めた理由 | 回線事業者の網の中で切れたとき、A 案は切りかわらず通信が止まったままになる（実験で確かめた）。B 案は切りかわり、直ると戻る |
| 選ばなかった案と理由 | A 案は、閉域網のように「目の前のポートは up のまま向こうで切れる」故障に気づけない |
| 受け入れる弱み | 見張り先を決める手間と、見張り先そのものが止まると切りかわってしまうこと。見張り先は相手のルーターの本線側のアドレスにし、/32 の経路を本線に固定する |
| 見直す条件 | 回線事業者と BGP を結べるようになったとき。拠点が増えて、拠点ごとの IP SLA の管理が大変になったとき |

### 考えてみよう の答え（お題 216）

1. 見張りたいのは「本線の回線」で、サーバーではないからです。サーバーを見張ると、サーバーの保守で止めただけで、回線は元気なのに予備へ切りかわってしまいます。また、見張り先への /32 の経路は本線に固定するので、サーバーの /32 を本線に固定すると、本線が切れたときにそのサーバーにだけ予備でも届かなくなります（/32 のほうが /24 より優先されるため）。回線の向こう側の機器（本社のルーターの本線側 10.216.7.2）を見張るのがよい理由です。
2. 本社が気づけない故障のときに困ります。たとえば NW1 の拠点側（NW1 の Gi0/0）で切れると、B-BR はポートのダウンで予備に切りかわりますが、B-HQ の Gi0/0 は up のままなので、帰りの通信を NW1 に送り、NW1 で捨てられます。本社側にも IP SLA と track を入れて、拠点のルーターの本線側（10.216.5.2）を見張ると防げます。

検証環境で試した出力（NW1 の Gi0/0 を止めたとき）：

```
B-HQ#show ip interface brief | include 0/0
GigabitEthernet0/0         10.216.7.2      YES NVRAM  up                    up
B-HQ#show ip route static
S        10.216.11.0/24 [1/0] via 10.216.7.1

C:\>ping 10.216.201.10
Request timed out.
Request timed out.
Request timed out.
Request timed out.
```

B-HQ に入れた設定：

```
ip sla 1
 icmp-echo 10.216.5.2 source-interface GigabitEthernet0/2
 frequency 5
ip sla schedule 1 life forever start-time now
track 1 ip sla 1 reachability
ip route 10.216.5.2 255.255.255.255 10.216.7.1
no ip route 10.216.11.0 255.255.255.0 10.216.7.1
ip route 10.216.11.0 255.255.255.0 10.216.7.1 track 1
```

入れたあと：

```
B-HQ#show ip route static
S        10.216.5.2/32 [1/0] via 10.216.7.1
S        10.216.11.0/24 [250/0] via 10.216.8.1

C:\>ping 10.216.201.10
Reply from 10.216.201.10: bytes=32 time=1ms TTL=125
```

3. 経路のやりとり（BGP や OSPF）は、隣のルーターと定期的にあいさつし、あいさつが途切れると経路を消します。行きも帰りも同じ仕組みで自動に切りかわるので、見張り先を決める手間がなく、帰りの経路の入れ忘れも起きません。拠点や経路が増えても設定がふくらみにくいのもよいところです。速く切りかえたいときは BFD を組み合わせます。

## 解答例 お題 217 ACL とステートフル FW

### 比べた結果

| 観点 | A 案（L3 スイッチの ACL） | B 案（ステートフルの FW） |
| --- | --- | --- |
| 帰りの通信の通し方 | 帰りの通信も ACL（FROM-SRV）に 1 行ずつ書く。TCP は established（ACK か RST の付いたパケット）で通す | FW がつながりを覚えて（show conn）、その帰りだけを自動で通す |
| 拒否したときの返事 | ICMP で「通せない」と返す（相手には No route to host、ping は Packet filtered） | 何も返さず捨てる（相手には Connection timed out） |
| 止めた通信の記録 | ACL の行に log を付けると出せるが、CPU で処理するので量が多いと抑えられる。数（match）は見える | 止めた通信を 1 つずつログに出せる（%ASA-2-106001）。syslog サーバーに送って残す |
| サーバーが DNS を使うようになったとき | 行きと帰りの 2 行が要る。帰りの行は「DNS サーバーの 53 番からなら、どのポートへも通す」になってしまう | 行きの 1 行だけでよい。帰りはつながりの表で通る |
| 費用・機器の数・性能 | 今ある L3 スイッチでできる。速い | FW が要る（機器・ライセンス・保守）。通せる量は FW の性能で決まる |
| ルールを変えるときの手間 | 行きと帰りの両方を直す。片方の直し忘れがおきやすい | 行きのルールだけ直せばよい |

### 実験の出力（おもなところ）

利用者 → サーバー（ssh は許していない）：

```
[root@a-user ~]# ssh -o ConnectTimeout=3 root@10.217.100.10
ssh: connect to host 10.217.100.10 port 22: No route to host

[root@b-user ~]# ssh -o ConnectTimeout=3 root@10.217.200.10
ssh: connect to host 10.217.200.10 port 22: Connection timed out
```

サーバー → 利用者（始められない）：

```
[root@a-srv ~]# curl -m 3 http://10.217.10.11
curl: (7) Failed to connect to 10.217.10.11 port 80 after 2 ms: No route to host
[root@a-srv ~]# ping -c 2 10.217.10.11
From 10.217.100.1 icmp_seq=1 Packet filtered
From 10.217.100.1 icmp_seq=2 Packet filtered

[root@b-srv ~]# curl -m 3 http://10.217.20.11
curl: (28) Failed to connect to 10.217.20.11 port 80 after 2500 ms: Connection timed out
```

表（A は ACL、B はつながりの表）：

```
A-L3SW#show access-lists
Extended IP access list FROM-SRV
    10 permit tcp host 10.217.100.10 eq www 10.217.10.0 0.0.0.255 established (1 match)
    20 permit icmp host 10.217.100.10 10.217.10.0 0.0.0.255 echo-reply (2 matches)
    100 deny ip any any (3 matches)
Extended IP access list TO-SRV
    10 permit tcp 10.217.10.0 0.0.0.255 host 10.217.100.10 eq www (1 match)
    20 permit icmp 10.217.10.0 0.0.0.255 host 10.217.100.10 echo (2 matches)
    100 deny ip any any (1 match)

B-FW#show conn
2 in use, 2 most used

ICMP dmz      10.217.200.10:2 inside   10.217.20.11:2, idle 0:00:10, bytes 64, flags 
TCP  dmz      10.217.200.10:80 inside   10.217.20.11:49173, idle 0:00:10, bytes 520, flags UIO
```

FW のログ：

```
B-FW#show logging | include 106
%ASA-2-106001: Inbound TCP connection denied from 10.217.200.10/49201 to 10.217.20.11/80 flags SYN  on interface dmz
```

### 設計判断の記録（例）

| 項目 | 書いたこと |
| --- | --- |
| 決めたこと | サーバーセグメントの前に FW を置く（B 案） |
| 背景と要件 | 利用者からは Web と ping だけ。サーバーからは始めさせない。止めた通信を監査のために記録する。予算は限られる |
| 比べた案 | A 案：L3 スイッチの ACL／B 案：ステートフルの FW |
| 決めた理由 | 記録：FW は止めた通信を 1 つずつ syslog に残せる。帰りの通信：FW は本当にあるつながりの帰りだけを通す。変更：行きのルールだけ直せばよく、まちがいが少ない |
| 選ばなかった案と理由 | A 案は費用はかからないが、帰りの通信を広めに開ける必要があり（established や DNS の帰り）、記録も十分に残せない |
| 受け入れる弱み | FW の費用と、FW が止まるとサーバーに届かないこと（FW を 2 台の冗長構成にする）。通せる量が FW の性能で決まる |
| 見直す条件 | 監査の要件がなくなり、予算が足りないとき（A 案で始めて、あとから FW を足す） |

### 考えてみよう の答え（お題 217）

1. A 案は、FROM-SRV に「サーバー → DNS サーバーの UDP 53」、TO-SRV に「DNS サーバーの UDP 53 → サーバー」の 2 行を足します。帰りの行は、つながりを覚えていないので「送り元のポートが 53 なら、サーバーのどのポートへも通す」になり、広く開いてしまいます。B 案は、dmz の入口に ACL を作って「サーバー → DNS サーバーの UDP 53」を 1 行書き、access-group で dmz に付けるだけです。帰りは FW が覚えたつながりで通り、DNS の中身も inspect dns（初期設定で入っている）で確かめます。どちらも、大きな応答のための TCP 53 も考えます。
2. established がないと、サーバーは「送り元のポートを 80 にすれば」利用者のどのポートへも新しいつながりを始められます（サーバーが乗っ取られたときに使われます）。established があっても、ACL は ACK の付いたパケットかどうかを見るだけで、そのつながりが本当にあるかは知りません。ACK を付けたにせのパケットは通ってしまいます。ここが FW との違いです。
3. L3 スイッチの ACL には、大まかな仕切り（このセグメントからあのセグメントへは何も通さない、など）を任せ、近いところで早く止めます。FW には、サービスごとの細かいルール・つながりの表・記録を任せます。2 つ重ねると、片方の設定ミスがあっても、もう片方で止められます。

## 解答例 お題 218 VIP の切りかえと負荷分散

### 比べた結果

| 観点 | A 案（keepalived の VIP） | B 案（HAProxy で振り分け） |
| --- | --- | --- |
| ふだん受けているサーバーの台数 | 1 台（VIP を持つ A-WEB1 だけ。A-WEB2 は待っている） | 2 台（交互に受ける） |
| Web（httpd）だけが止まったとき | vrrp_script が気づいて VIP を手放し、A-WEB2 が引き継ぐ | ヘルスチェックで B-WEB1 を外し、B-WEB2 だけに渡す |
| サーバーごと止まったとき | VRRP の広告が止まり、A-WEB2 が引き継ぐ | ヘルスチェックで外す |
| 振り分ける機器（B-LB）が止まったとき | （振り分ける機器はない） | 全部止まる。B-LB が 1 台だけだと、ここが弱いところ |
| 台数を増やすとき | 増やしても、受けるのは VIP を持つ 1 台だけ（負荷は分けられない） | haproxy.cfg に server の行を足すだけ |
| ログイン状態を持つアプリ | 1 台が受けるので気にしなくてよい（切りかわると消える） | 毎回ちがうサーバーに行くので工夫が要る（考えてみよう 3） |
| 機器の数・作る手間 | Web サーバー 2 台だけ | 振り分ける機器が要る（止まらないようにするなら 2 台） |

本物での切りかえの時間のめやす：A 案は、httpd が止まると vrrp_script（2 秒ごと、2 回失敗）で 4 秒ほど、サーバーごと止まると広告が 3 回ほど届かなくなって 3 秒ほどで切りかわります。B 案は、ヘルスチェック（2 秒ごと、3 回失敗）で 6 秒ほどで外れます。外れるまでの間の要求は、一部がエラーになることがあります。

### 実験の出力（おもなところ）

ふだん：

```
[root@cl-a ~]# for i in 1 2 3 4; do curl -s http://10.218.10.100; done
A-WEB1
A-WEB1
A-WEB1
A-WEB1

[root@cl-b ~]# for i in 1 2 3 4; do curl -s http://10.218.20.10; done
B-WEB1
B-WEB2
B-WEB1
B-WEB2
```

WEB1 の httpd を止めたあと：

```
[root@cl-a ~]# for i in 1 2 3 4; do curl -s -m 3 http://10.218.10.100; done
A-WEB2
A-WEB2
A-WEB2
A-WEB2
[root@a-web2 ~]# ip -br addr show eth0
eth0             UP             10.218.10.12/24 10.218.10.100/24 
[root@a-web2 ~]# journalctl -u keepalived | tail -3
Dec 19 21:03:14 a-web2 Keepalived_vrrp[975]: (VI_1) Entering MASTER STATE
Dec 19 21:03:14 a-web2 Keepalived_vrrp[975]: (VI_1) setting VIPs.
Dec 19 21:03:14 a-web2 Keepalived_vrrp[975]: (VI_1) Sending/queueing gratuitous ARPs on eth0 for 10.218.10.100

[root@cl-b ~]# for i in 1 2 3 4; do curl -s -m 3 http://10.218.20.10; done
B-WEB2
B-WEB2
B-WEB2
B-WEB2
[root@b-lb ~]# journalctl -u haproxy | tail -1
Dec 19 21:03:22 b-lb haproxy[3320]: [WARNING]  (3320) : Server webs/web1 is DOWN, reason: Layer4 connection problem, info: "Connection refused", check duration: 0ms. 1 active and 0 backup servers left. 0 sessions active, 0 requeued, 0 remaining in queue.
```

B-LB の電源を切ったあと：

```
[root@cl-b ~]# curl -m 3 http://10.218.20.10
curl: (28) Connection timed out after 3001 milliseconds
```

### 設計判断の記録（例）

| 項目 | 書いたこと |
| --- | --- |
| 決めたこと | HAProxy で振り分ける（B 案）。HAProxy は 2 台にして、keepalived の VIP で冗長化する（お題 90 の形） |
| 背景と要件 | 1 台止まっても同じアドレスで使えること。アクセスが増えたら台数で受け止めたい。予算は少し |
| 比べた案 | A 案：keepalived の VIP で片方に寄せる／B 案：HAProxy で 2 台に振り分ける |
| 決めた理由 | 止まったとき：どちらも続く。増やすとき：B 案は server の行を足すだけで負荷を分けられる。A 案は何台にしても受けるのは 1 台 |
| 選ばなかった案と理由 | A 案は安くて簡単だが、「台数を増やして受け止めたい」に合わない |
| 受け入れる弱み | 振り分ける機器が増える（2 台にしないと、そこで全部止まる）。ログイン状態の持ち方を決める必要がある |
| 見直す条件 | アクセスが増える見込みがなく、予算をできるだけ抑えたいとき（A 案で十分） |

予算がどうしても足りないときは、Web サーバーの 2 台に HAProxy と keepalived を同居させる形もあります（VIP を持つほうの HAProxy が、自分ともう 1 台に振り分ける）。

### 考えてみよう の答え（お題 218）

1. httpd が止まっても VIP は A-WEB1 に残ったままになり、利用者はつながらなくなります。keepalived が見ているのは「サーバー（keepalived）が生きているか」だけで、Web が動いているかは vrrp_script を書かないとわかりません。

検証環境で試した出力（A-WEB1 の keepalived.conf から track_script を消して keepalived を再起動し、httpd を止めたとき）：

```
[root@a-web1 ~]# ip -br addr show eth0
eth0             UP             10.218.10.11/24 10.218.10.100/24 

[root@cl-a ~]# curl -m 3 http://10.218.10.100
curl: (7) Failed to connect to 10.218.10.100 port 80 after 1 ms: Connection refused
```

試したら、keepalived.conf を元に戻し、httpd を起動して keepalived を再起動します。

2. B-LB を 2 台にして、keepalived の VIP を 2 台で持ちます。利用者は VIP につなぎ、ふだんは片方の HAProxy が受け、止まるともう片方が引き継ぎます。vrrp_script で HAProxy が動いているかも見張ります（お題 90 の形）。
3. 同じ利用者を同じサーバーに送り続ける設定（クッキーで覚える cookie SERVERID insert や、送り元のアドレスで決める balance source）にします。ただし、そのサーバーが止まるとログイン状態は消えます。よりよいのは、ログイン状態をサーバーのメモリーではなく、共有の置き場所（DB や Redis など）に持つことです。そうすれば、どのサーバーに行っても続きから使えます。

## 解答例 お題 219 拠点の AP のモード

### 比べた結果

| 観点 | A 案（ローカルモード） | B 案（FlexConnect のローカルスイッチング） |
| --- | --- | --- |
| 端末のアドレス | 本社の VLAN 20（10.182.20.11） | 拠点の VLAN 120（10.182.120.100） |
| 拠点のプリンターへの通り道 | AP → WAN → 本社の WLC1 → 本社の VLAN 20 → WAN → 拠点のプリンター。行きも帰りも WAN を 2 回通る | 拠点の中で届く（tracert で 1 ホップ） |
| WAN が止まったとき | AP は WLC とつながらなくなり、端末を受け付けなくなる。端末は近くのほかの AP を探す | AP はスタンドアロンになり、PSK の SSID はそのまま使える。拠点のプリンターも使える |
| WAN の帯域への影響 | 端末の通信が全部 WAN を通る | 本社あての通信だけ WAN を通る |
| 拠点に要る設定 | AP の管理用の VLAN だけ（端末の VLAN と DHCP は本社） | 端末の VLAN と DHCP も拠点に要る |
| 802.1X の SSID | RADIUS への問い合わせは WLC がする | ふだんは WLC 経由。WAN が止まると、新しい端末は RADIUS に問い合わせられない（考えてみよう 1） |

本物での時間のめやす：WAN が止まってから、AP が「WLC とつながらない」と判断するまで、初期設定では数十秒かかります。

### 実験の出力（おもなところ）

ふだんの NOTE-BR2（A 案：AP-BR-02）と NOTE-BR1（B 案：AP-BR-01）：

```
C:\>ipconfig
   IPv4 Address....................: 10.182.20.11
   Default Gateway.................: 10.182.20.1
C:\>tracert 10.182.120.50
  1   0 ms      0 ms      1 ms      10.182.20.1
  2   0 ms      0 ms      1 ms      10.182.255.2
  3   0 ms      0 ms      1 ms      10.182.120.50

C:\>ipconfig
   IPv4 Address....................: 10.182.120.100
   Default Gateway.................: 10.182.120.1
C:\>tracert 10.182.120.50
  1   0 ms      0 ms      1 ms      10.182.120.50
```

BR-RTR の Gi0/0 を止めたあと：

```
WLC1#show ap summary
Number of APs: 0

（NOTE-BR1）
C:\>ping 10.182.120.50
Reply from 10.182.120.50: bytes=32 time=3ms TTL=128

（NOTE-BR2）
C:\>ipconfig
   IPv4 Address....................: 10.182.120.101
   Default Gateway.................: 10.182.120.1
```

NOTE-BR2 のアドレスが 10.182.120.101 に変わっています。AP-BR-02（ローカルモード）が WLC を失って端末を受け付けなくなったので、NOTE-BR2 は AP-BR-01（FlexConnect のスタンドアロン）につなぎ直し、拠点の VLAN 120 のアドレスをもらいました。

### 設計判断の記録（例）

| 項目 | 書いたこと |
| --- | --- |
| 決めたこと | 拠点の AP は FlexConnect のローカルスイッチング（B 案）にする |
| 背景と要件 | 拠点のプリンターをよく使う。WAN が止まっても拠点の中は続けたい。管理は WLC1 で一括。WAN は細い |
| 比べた案 | A 案：ローカルモード（中央スイッチング）／B 案：FlexConnect のローカルスイッチング |
| 決めた理由 | プリンター：B 案は拠点の中で届き、A 案は WAN を 2 回通る。WAN が止まったとき：B 案は使い続けられる。帯域：B 案は本社あての通信だけが WAN を通る。管理：どちらも WLC1 で一括できる |
| 選ばなかった案と理由 | A 案は、拠点の通信まで WAN を通り、WAN が止まると拠点の無線が全部使えなくなる |
| 受け入れる弱み | 拠点に端末用の VLAN と DHCP が要る。802.1X の SSID を使うなら、WAN が止まったときの認証の手当てが要る |
| 見直す条件 | 拠点のサーバーやプリンターがなくなり、通信が全部本社あてになったとき。全部の通信を本社の FW で調べる決まりができたとき |

### 考えてみよう の答え（お題 219）

1. すでにつながっている端末は、次の認証のやり直しまでは使い続けられます。新しくつなぐ端末は、RADIUS に問い合わせられないので認証できません。使い続けるには、FlexConnect のローカル認証（AP 自身が小さな RADIUS サーバーになり、ユーザーの一覧を持つ）を使うか、拠点の中に RADIUS サーバーを置いて Flex プロファイルに登録します。
2. 通信がもともと全部本社に行くなら、A 案でもかまいません。WAN を 2 回通るむだがなく、拠点に端末用の VLAN と DHCP を作らずにすみます。WAN が止まると、どちらの案でも本社のサーバーは使えません。
3. A 案は、50 拠点の端末の通信が全部 WLC と本社を通るので、WLC の処理できる量・本社の回線・本社の DHCP のアドレスの数を大きくする必要があります。拠点の設定は少なくてすみます。B 案は、拠点ごとに VLAN と DHCP が要り、WLC には拠点ごとの site tag と Flex プロファイルを作ります。数が多いので、同じ形をテンプレートや自動化（お題集「ネットワークの自動化」）で作ると、まちがいを減らせます。

## 解答例 お題 220 設定の配り方

### 比べた結果

| 観点 | A 案（Jinja2＋Netmiko） | B 案（Ansible のリソースモジュール） |
| --- | --- | --- |
| 2 回目に流したとき | 毎回、作った設定の全部（18 行）を送る。差分はなし、ログのファイルは増える | 機器の今の設定と比べ、同じなら何も送らない（changed=0） |
| データのまちがいに気づくか | 気づかない。エラーが出ても最後まで送り、保存し、終了コード 0 | 気づく。エラーで fatal になって止まり、終了コード 2 |
| まちがいの広がり方 | interface GigabitEthernet1/0/99 がエラーになると、IOS は前のポート（Gi1/0/1）の設定モードのままなので、そのあとの行が Gi1/0/1 に入る（PC1 のポートが PRINTER1・VLAN 30 になった） | エラーの行で止まり、あとの行は送らない。ほかのポートは変わらない |
| 試し流しで見えるもの | --dry-run は、作った設定の全部（機器とは比べない） | --check は、機器と比べて送る予定のコマンドだけ（"commands"） |
| データから消したとき | 機器からは消えない（テンプレートは足す設定だけを作る） | state で決まる。vlans.yml（overridden）はデータにない VLAN を消す。ports.yml（merged）は消さない |
| 作る手間・覚えること | Python・Jinja2・Netmiko。エラーの扱い・ログ・並べて流すことなども自分で作って直す | Ansible の書き方と YAML。くり返し流しても同じ結果・試し流し・エラーで止まる、はモジュールがしてくれる |
| 対応できる設定の幅 | CLI で書けるものは何でも | リソースモジュールがある機能（VLAN・インターフェースなど）。ないものは ios_config で行を書く |

### 実験の出力（おもなところ）

2 回流す：

```
[root@auto1 netauto]# python3 deploy.py --limit ACC1
===== ACC1 (10.199.99.11) 18 行
（変更なし）
[root@auto1 netauto]# python3 deploy.py --limit ACC1
===== ACC1 (10.199.99.11) 18 行
（変更なし）
[root@auto1 netauto]# ls logs
ACC1_20261219-211242.log  ACC1_20261219-211306.log

[root@auto1 netops]# ansible-playbook ports.yml --ask-vault-pass --limit acc1 -v
（中略）
ok: [acc1] => {"before": [...], "changed": false, "commands": []}
（中略）
acc1                       : ok=2    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0   
```

A 案でまちがいを入れたとき：

```
[root@auto1 netauto]# python3 deploy.py --limit ACC1
netadmin のパスワード: 
===== ACC1 (10.199.99.11) 18 行
--- before
+++ after
@@ -18,8 +18,8 @@
 redundancy
  mode sso
 interface GigabitEthernet1/0/1
- description PC1
- switchport access vlan 10
+ description PRINTER1
+ switchport access vlan 30
  switchport mode access
  negotiation auto
  spanning-tree portfast
[root@auto1 netauto]# echo "終了コード $?"
終了コード 0
[root@auto1 netauto]# grep -n Invalid logs/*.log | tail -3
logs/ACC1_20261219-211413.log:19:% Invalid input detected at '^' marker.

ACC1#show interfaces status | include Gi1/0/[12] 
Gi1/0/1   PRINTER1           connected    30         a-full a-1000 RJ45
Gi1/0/2   PRINTER1           notconnect   30         auto     auto RJ45
```

B 案でまちがいを入れたとき：

```
TASK [説明] *********************************************************************
fatal: [acc1]: FAILED! => {"changed": false, "msg": "interface GigabitEthernet1/0/99\r\n                       ^\r\n% Invalid input detected at '^' marker.\r\nACC1(config)#"}

NO MORE HOSTS LEFT *************************************************************

PLAY RECAP ********************************************************************
acc1                       : ok=0    changed=0    unreachable=0    failed=1    skipped=0    rescued=0    ignored=0   

[root@auto1 netops]# echo "終了コード $?"
終了コード 2

ACC1#show interfaces status | include Gi1/0/[12] 
Gi1/0/1   PC1                connected    10         a-full a-1000 RJ45
Gi1/0/2   PRINTER1           notconnect   30         auto     auto RJ45
```

試し流し（A は作った設定の全部、B は変わるところだけ）：

```
[root@auto1 netauto]# python3 deploy.py --dry-run --limit ACC1
===== ACC1 (10.199.99.11) 18 行
vlan 10
 name USERS
vlan 30
 name PRINTER
（中略）
interface GigabitEthernet1/0/2
 description PRINTER1
 switchport mode access
 switchport access vlan 30

（acc1.yml の PC1 を PC1-1F にして）
[root@auto1 netops]# ansible-playbook ports.yml --ask-vault-pass --limit acc1 --check -v
changed: [acc1] => {"before": [...], "changed": true, "commands": ["interface GigabitEthernet1/0/1", "description PC1-1F"]}
```

### 設計判断の記録（例）

| 項目 | 書いたこと |
| --- | --- |
| 決めたこと | ふだんの変更は Ansible のリソースモジュール（B 案）で配る。データは \~/netops の 1 か所だけにする |
| 背景と要件 | データを直して配る。まちがいに早く気づき広げない。何度流しても同じ結果。チームのだれでも使える |
| 比べた案 | A 案：Jinja2＋Netmiko のスクリプト／B 案：Ansible のリソースモジュール |
| 決めた理由 | まちがい：B 案は止まって知らせる（終了コード 2）。A 案は気づかず、ほかのポートを書きかえた。くり返し：B 案は同じなら送らない。試し流し：B 案は送る予定のコマンドが見える。チーム：B 案は書き方が決まっていて、作った人でなくても読める |
| 選ばなかった案と理由 | A 案は何でも書けるが、エラーの扱いや差分を自分で作って直し続ける必要がある |
| 受け入れる弱み | リソースモジュールがない設定は ios_config で書く。Ansible と vault の使い方をチームで覚える |
| 見直す条件 | 新しい機器を最初から作る（設定の全部を作る）ときは、テンプレートで設定の全部を作る A 案の形が向いている |

### 考えてみよう の答え（お題 220）

1. send\_config\_set に error\_pattern を付けて、エラーの行が出たら例外で止まるようにします。まちがいの行で止まるので、あとの行が前のポートに入ることもなく、save\_config も流れません（止まる前の行は入ったままなので、表示を見て直します）。データを流す前に、ポート名が機器にあるかを確かめる（show interfaces status と比べる）のも効きます。

検証環境で試した出力（deploy.py を直して、まちがいを入れたとき）：

```
[root@auto1 netauto]# sed -i 's/conn.send_config_set(lines)/conn.send_config_set(lines, error_pattern=r"% Invalid")/' deploy.py
[root@auto1 netauto]# python3 deploy.py --limit ACC1
netadmin のパスワード: 
===== ACC1 (10.199.99.11) 18 行
Traceback (most recent call last):
  File "/root/netauto/deploy.py", line 50, in <module>
    output = conn.send_config_set(lines, error_pattern=r"% Invalid")
netmiko.exceptions.ConfigInvalidException: Invalid input detected at command: interface GigabitEthernet1/0/99
[root@auto1 netauto]# echo "終了コード $?"
終了コード 1

ACC1#show interfaces status | include Gi1/0/[12] 
Gi1/0/1   PC1                connected    10         a-full a-1000 RJ45
Gi1/0/2   PRINTER1           notconnect   30         auto     auto RJ45
```

本物の Python では、Traceback に netmiko の中の行も表示されます。試したら、vars/switches.yaml と deploy.py を元に戻します。

2. ios\_config で、入れたい行（lines）と、その行が入る場所（parents）を書きます（お題 213 の保存やバックアップでも使いました）。ios\_config は running-config と行を比べて、ない行だけを送るので、くり返し流しても同じ結果になります。ただし、「データにない設定を消す」ことはしないので、消すときは no の行を書きます。
3. 同じ設定（たとえばポートの説明と VLAN）を、2 か所のデータ（vars/switches.yaml と host\_vars）で持たないことです。片方だけ直すと、もう片方を流したときに元に戻ってしまい、どちらが正しいのか分からなくなります。「この設定はこの道具とこのデータ」と受け持ちを決めて、データは 1 か所にします。
