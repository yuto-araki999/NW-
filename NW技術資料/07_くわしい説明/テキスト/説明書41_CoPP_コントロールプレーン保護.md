# 説明書 41 CoPP コントロールプレーン保護

パワーポイント資料「41 CoPP コントロールプレーン保護」を、1枚ずつくわしく説明したもの。

## スライド2 まずここだけ: たとえと考える順番

### このページで言いたいこと

スイッチやルータの中では、荷物を運ぶ部品と、考える部品 (CPU) が別です。運ぶ部品はとても速く、CPUは細い道です。

### CPUに来る荷物

- 機器あての荷物: SSH、監視、OSPFのあいさつ。
- 例外の荷物: 寿命が切れた物、ARP、記録を取る設定に当たった物。

ここに大量の荷物が来ると、CPUが大事な仕事をできなくなります。CoPPは、CPUの前に受付を置き、種類ごとに数を決めて通す仕組みです。

### 一番大事なこと

受付を厳しくしすぎると、OSPFやBGPのあいさつまで断ってしまい、**自分で障害を起こします**。

## スライド3 結論と要点

### 6つの結論を、言葉を足して説明します

1. **運ぶ部品と、CPUは別**: 説明書29で説明しました。
2. **守るのは、機器あての荷物**: PCとサーバの通信には、影響しません。
3. **だれから、と、どれだけ**: 先に、番号で絞ります (説明書38)。残った物を、数で抑えます。
4. **初めは、数えるだけ**: スライド9で説明します。
5. **会話の荷物は、絞りすぎない**: 全部の隣が同時につなぎ直すとき、一気に増えます。
6. **Catalystは、初めから入っている**: スライド6で説明します。

## スライド4 守る場所: 機器に入る人、機器どうしの会話、通る荷物

### このページで言いたいこと

CoPPは、どの口から来ても、CPUの手前の1か所で働きます。口ごとに門番を置かなくてよいのが、利点です。

### くわしい表・設定・補足 (パワポから移した物)

| プレーン | 内容 | 主な保護策 |
| --- | --- | --- |
| 管理 | 人や監視が装置を操作 | VTYのACL、SSH、SNMPv3、管理VRF、AAA |
| 制御 | 装置どうしの情報交換 | 認証、TTL保護、passive-interface、最大経路数 |
| データ | 利用者の通信 | ACL、uRPF、ストーム制御、QoS |
| 共通の最後の砦 | CPUに届く通信の総量 | **CoPP / CPPr / 装置内蔵のCPUキュー** |

### 門番と受付の違い

- 門番 (ACL): だれを入れるか。入れないと決めた人は、0。
- 受付 (CoPP): 入れてよい人でも、**1秒に何件まで**か。

正しい監視サーバでも、設定をまちがえて1秒に何万回も聞いてくれば、CPUは忙しくなります。受付は、それを抑えます。

### このページの言葉

| 言葉 | 意味 |
| --- | --- |
| CoPP | 機器自身のCPUに届く通信の量を、制限する機能 |

## スライド5 CPUに来る荷物: 絶対に要る物と、少しでよい物

### このページで言いたいこと

表の上ほど大事で、下ほど、少なくてよい物です。

### くわしい表・設定・補足 (パワポから移した物)

| 分類 | 通信 | 平常時の目安 | 絞った場合の影響 |
| --- | --- | --- | --- |
| 最重要 | BPDU、LACP、UDLD、BFD | 数〜数百pps | ループ、束の切断 |
| ルーティング | OSPF、BGP、EIGRP、PIM、HSRP | 数〜数百pps。再同期時は数千 | 隣接断、収束遅延 |
| アドレス解決 | ARP、ND、glean | 端末数に比例。数十〜数百pps | 新規通信が開始できない |
| 基盤中継 | DHCP(リレー・Snooping)、IGMP | 始業時に集中 | 端末がつながらない |
| 管理 | SSH、SNMP、NTP、TACACS+、syslog | 監視の周期で増減 | 操作不能、監視の欠測 |
| 診断 | ping、traceroute | 少量 | 診断できない(優先度は低い) |
| 不要・攻撃 | TTL切れ、IPオプション、断片、未知 | ほぼ0 | なし。強く絞る |

- **測り方**: 装置ごとに1〜2週間、始業時・バックアップ時・回線切替試験時の最大値を記録する
- **計算例**: 端末1,000台のVLANで、停電復旧時に全台がARPとDHCPを一斉に出すと数千pps。上限を平常値だけで決めると復旧が長引く

### pingが抜けるのは、故障とは限らない

機器あてのpingは、CPUが答えます。受付で数を抑えているので、たくさん打つと、一部が返ってきません。traceroute の途中に * が出るのも、同じ理由のことがあります。

### 「機器へのpingが抜ける」と「通信が切れる」は別

機器の向こう側のサーバへpingを打ち、抜けないなら、荷物は正しく運ばれています。お客様や上司に説明するとき、この違いをはっきりさせます。

### このページの言葉

| 言葉 | 意味 |
| --- | --- |
| HSRP | 2台で1つのゲートウェイのIPを守る、Ciscoの方式 |
| ARP | IPから、相手のMACアドレスを調べる呼びかけ |

## スライド6 Catalystには、初めから受付がいる

### このページで言いたいこと

Catalyst 9000では、自分でCoPPを作らなくても、初めから守られています。することは、ときどき見ることです。

```
show platform hardware fed switch active qos queue stats internal cpu policer
```

長いコマンドです。見るのは、右側の**捨てた数 (Drop)** です。0でない列があれば、名前を見ます。

### くわしい表・設定・補足 (パワポから移した物)

```
# show platform hardware fed switch active
    qos queue stats internal cpu policer
(表示例: 要約)
QId  Queue Name            Rate(def) Rate(set) Drop
 0   DOT1X Auth            1000      1000       0
 1   L2 Control            2000      2000       0
 2   Forus traffic         4000      4000       0
 4   Routing Control       5400      5400       0
 5   Forus Address res     4000      4000   18223
12   BROADCAST             600       600        0
14   Forwarding / glean    1000      1000       0
```

```
policy-map system-cpp-policy
 class system-cpp-police-forus-addr-resolution
  police rate 6000 pps
! 既定へ戻す
# cpp system-default
```

- **Forus**: 「装置自身宛」の意味。SSH、SNMP、pingなど
- **Drop列**: 増え続けるキューが原因の入口。上の例はARPが上限を超えている
- **値は機種・版数依存**: 上の数値は形式の例。必ず実機の表示を基準にする
- **考え方**: 既定のまま使い、破棄が出たキューだけを調査。上限を上げる前に「なぜ多いか」を直す

- **変更できる範囲**: クラス名は固定で、追加はできない。値だけを変更する
- **上げる条件**: 端末数の多いDIST/コアで正当なARPが多い場合など、理由を記録して実施

### 例

ARPの列で捨てている。→ 端末が多すぎるか、だれかが番号を端から順に調べている。輪になっているときにも増えます。

コマンドの形は、機種と版数で変わります (要確認)。

## スライド7 ルータでは、自分で受付を作る

### いつ読むページか

インターネットに面したルータなど、知らない相手から荷物が来る機器を守るときです。

### くわしい表・設定・補足 (パワポから移した物)

| クラス | 一致条件 | 上限の例 | 超過時 |
| --- | --- | --- | --- |
| COPP-CRITICAL | BGP(ピア限定)、OSPF、BFD、HSRP | 制限しない、または十分大きく | transmit |
| COPP-MGMT | 管理網からのSSH、SNMP、TACACS+、NTP | 2 Mbps | drop |
| COPP-MONITOR | ping、traceroute | 256 kbps | drop |
| COPP-FRAG | 断片化された装置宛 | 64 kbps | drop |
| COPP-UNDESIRABLE | ACLで拒否すべき既知の不正 | 8 kbps | **常にdrop** |
| class-default | 上記以外 | 512 kbps | 最初はtransmit、後にdrop |

- **順番**: CRITICAL → UNDESIRABLE → MGMT → MONITOR → 既定。上から評価
- **相手を限定**: 「BGPなら許可」ではなく「ピアのIPからのBGPだけ許可」。残りは既定クラスへ落とす
- **暗黙の動作**: CoPPのACLでの deny は「このクラスに入れない」という意味で、破棄ではない

- **値の決め方**: 実測の最大値×3〜5倍を開始点にする
- **ppsとbps**: 小さなパケットの攻撃にはpps制限が効く。機種で使える単位を確認
- **非IP**: ARPやCDPは class-default や専用クラスに入る。破棄の対象に含めない

### 「残り全部」に注意

種類を作り忘れた荷物は、全部ここに入ります。BFD、HSRP、IPsecの鍵の交換、DHCP、NTP…。忘れた物をごく少しに絞ると、混んだ日にだけ切れる、という見つけにくい障害になります。

まず、残り全部に何が来ているかを、数週間見ます。

### このページの言葉

| 言葉 | 意味 |
| --- | --- |
| BFD | 短い間隔で合図を送り、相手の故障を1秒前後で見つける |

## スライド8 数えるだけで始める設定

### いつ読むページか

ルータに受付を作る、最初の日です。

### くわしい表・設定・補足 (パワポから移した物)

```
ip access-list extended COPP-BGP
 permit tcp host 172.31.20.2 any eq bgp
 permit tcp host 172.31.20.2 eq bgp any
ip access-list extended COPP-IGP
 permit ospf 10.255.0.0 0.0.255.255 any
 permit udp any any eq 3784
ip access-list extended COPP-MGMT
 permit tcp 10.254.0.0 0.0.0.255 any eq 22
 permit udp host 10.254.0.30 any eq snmp
 permit udp host 10.254.0.123 eq ntp any
 permit tcp host 10.254.0.41 eq tacacs any
ip access-list extended COPP-BAD
 permit ip any any option any-options
!
class-map match-any COPP-CRITICAL
 match access-group name COPP-BGP
 match access-group name COPP-IGP
class-map match-any COPP-MGMT
 match access-group name COPP-MGMT
class-map match-any COPP-BAD
 match access-group name COPP-BAD
```

```
policy-map COPP
 class COPP-CRITICAL
  police 8000000 conform-action transmit
    exceed-action transmit
 class COPP-BAD
  police 8000 conform-action drop
    exceed-action drop
 class COPP-MGMT
  police 2000000 conform-action transmit
    exceed-action transmit
 class class-default
  police 512000 conform-action transmit
    exceed-action transmit
!
control-plane
 service-policy input COPP
!
! 測定後に MGMT と default を
!   exceed-action drop へ変更
!
# show policy-map control-plane input
```

### conform と exceed

- conform-action transmit: 決めた数までは、通す。
- exceed-action transmit: 超えた分も、通す (数えるだけ)。
- exceed-action drop: 超えた分は、捨てる。

初めは、全部 transmit にします。数週間たって、正しい荷物の最大の数が分かったら、危ない種類から順に drop に替えます。

## スライド9 進め方: 測る → 知らせる → 絞る → 見直す

### このページで言いたいこと

数を決めるとき、ふだんの最大ではなく、**障害の後の最大**を使います。

### くわしい表・設定・補足 (パワポから移した物)

| 確認する試験 | 期待する結果 |
| --- | --- |
| OSPF/BGPの一斉再起動 (clear) | 通常と同じ時間で収束。CRITICALの破棄0 |
| 管理網以外からSSH | ACLで拒否、または既定クラスで制限 |
| 大量ping (検証環境) | CPU使用率が上がらず、隣接が維持 |
| 監視の一斉ポーリング | SNMPの欠測なし |
| スタック・SV切替 | 切替後もポリシーが有効 |

- **適用時の保険**: reload in 10、またはEEMで「5分後に service-policy を外す」処理を仕掛ける
- **抜けやすい通信**: 装置発の応答(NTP、TACACS+、DNS、syslog)は**戻りが装置宛**になる。送信元ポートで許可する
- **文書化**: クラスごとの根拠と実測値を設計書に残す

### なぜか

停電から戻ったとき、全部の機器が同時に起動し、全部の隣とつなぎ直し、全部の端末がARPを出します。ふだんの何十倍も来ます。ここで断ると、戻るのに何倍も時間がかかります。

### 半年後に起きること

新しい拠点を足し、BGPの相手が1つ増えた。受付の一覧に、その番号がない。「残り全部」の列に入り、混んだ日に切れる。機器を足す手順書に、「CoPPの一覧に足す」を入れておきます。

## スライド10 CPUが高いときの調べ方

### このページで言いたいこと

```
CPU utilization for five seconds: 92%/65%
```

- 前の92%: 全部の忙しさ。
- 後ろの65%: そのうち、荷物の処理で忙しい分。

後ろが高ければ、荷物です。前だけ高ければ、プログラムです。新しい機種では、この見え方が少し違うので、列の捨てた数も一緒に見ます。

### くわしい表・設定・補足 (パワポから移した物)

| 見えた通信 | 原因 | 対処 |
| --- | --- | --- |
| ARPが大量 | ループ、スキャン、端末の異常 | 該当ポートを停止、DAIのレート制限 |
| TTL=1 | 経路ループ、マルチキャスト機器 | 経路修正、送信側のTTL |
| SNMPが連続 | 監視の重複、全テーブル取得 | 間隔延長、SNMP viewで制限 |
| ICMPリダイレクト | 同一VLAN内の折り返し | no ip redirects |
| IGMP/mDNS | マルチキャストの過多 | スヌーピング、範囲の分割 |

```
# monitor capture CPU control-plane in match any
# monitor capture CPU limit duration 10
# monitor capture CPU start
# show monitor capture CPU buffer brief
# show platform software fed switch active
     punt packet-capture brief
!
# show ip traffic
# show platform software fed switch active
     punt cause summary
```

### CPUに来る荷物を、録画できる

このページの「くわしい表・設定・補足」に、CPUあての荷物だけを録画するコマンドがあります。10秒だけ取って、一番多い送り主を見れば、たいてい元が分かります。

### このページの言葉

| 言葉 | 意味 |
| --- | --- |
| ARP | IPから、相手のMACアドレスを調べる呼びかけ |

## スライド11 受付の前に、呼ばれる回数を減らす

### このページで言いたいこと

受付で断るより、初めから来ないようにする方が、ずっと良いです。

### くわしい表・設定・補足 (パワポから移した物)

```
no ip http server
no ip http secure-server     ! 使わない場合
no ip bootp server
no service pad
no ip source-route
ip options drop
ip ssh version 2
!
interface Vlan120
 no ip redirects
 no ip unreachables          ! 境界側
 no ip proxy-arp
 no cdp enable               ! 外部接続側
!
ip icmp rate-limit unreachable 100
login block-for 120 attempts 5 within 60
service tcp-keepalives-in
memory free low-watermark processor 100000
```

- **インフラACL**: 境界で「機器のアドレス帯宛」を遮断。CPUに届く前に落とす
- **管理VRF**: 管理通信の入口を1つにする
- **EEM**: CPU 80%超で状態を自動採取し保存
- **監視**: CPU、CPUキューの破棄、隣接数を常時取得

**注意**: no ip unreachables を全IFに入れると、経路MTU探索(Type3 Code4)が止まり「大きい通信だけ失敗」する。IPsecやGREが通る経路では外す

### 止めてはいけないお知らせ

「箱が大きすぎます」というお知らせ (説明書43) は、止めると通信が固まります。no ip unreachables を入れると、これも止まります。**トンネルを使う所や、MTUが変わる所では、入れません**。

どの口に何を入れるかを、表にしておきます。

### このページの言葉

| 言葉 | 意味 |
| --- | --- |
| ARP | IPから、相手のMACアドレスを調べる呼びかけ |

## スライド12 CPUの守りを考える前に、自分へ問うこと



### くわしい表・設定・補足 (パワポから移した物)

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 対象機器 | 役割ごとの必要性 | 境界・コアは必須 |
| 方式 | 既定 / 自作 | Catalyst=既定、ルータ=自作 |
| クラス | 分類と相手の限定 | 5〜6クラス |
| 上限値 | 実測と倍率 | 最大値×3〜5 |
| 超過時 | 通す / 捨てる | CRITICALは通す |
| 監視 | 破棄数、CPU | 増加をTrap |
| 緊急解除 | 手順、権限 | コンソールで service-policy を外す |

### 参考規格・資料

- **RFC 6192**: ルータの制御プレーン保護
- **RFC 7454**: BGPの運用とセキュリティ
- **Cisco**: Control Plane Policing設定ガイド
- **Cisco**: Catalyst 9000 CPU高騰の調査手順
- **Cisco**: IOS XE Hardening Guide

### 使い方

Catalystだけの網なら、することは2つです。

1. 平和な日に、捨てた数を控える。
2. CPUが高い日に、もう一度見て、増えた列の名前を読む。

受付を自分で作るのは、インターネットに面したルータからで十分です。
