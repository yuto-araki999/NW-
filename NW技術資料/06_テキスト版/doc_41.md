# 資料41 CoPP　コントロールプレーン保護

3つのプレーン・標準ポリシー・クラス設計・測定・調整・CPU高騰対応

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 11枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: 装置のCPUは細い。「誰からの、何の通信を、どれだけ受けるか」を決めて守る

- **転送と制御は別**: 転送はASICで高速、制御はCPU。CPUが詰まると隣接が切れて全体に波及
- **守るのは装置宛の通信**: SSH、SNMP、OSPF、BGP、ARP、ICMP、TTL切れなど
- **許可と量の2段構え**: ACLで相手を限定し、CoPPで量を制限
- **最初は測るだけ**: いきなり破棄にせず、平常時と障害時の量を取る
- **制御通信は絞りすぎない**: OSPFやBGPの再同期時は平常の数十倍になる
- **Catalystは標準で有効**: 既定値を理解し、必要な分だけ調整する

**※ 用語**: CoPP = 機器自身のCPUに届く通信の量を、制限する機能 / TTL = ルータを通るたびに1減る数。0で捨てられる

## スライド3: 3つのプレーン: 守る対象と手段を分けて考える

**要旨**: 管理・制御・データの各プレーンで、使う機能が異なる

【構成図】
- 箱: 管理プレーン SSH・SNMP・syslog、制御プレーン OSPF・BGP・STP・ARP、CPU、CoPP (ポリサー)、データプレーン: ASICで転送
- 線: 管理プレーン SSH・SNMP・syslog — 制御プレーン OSPF・BGP・STP・ARP
- 線: 制御プレーン OSPF・BGP・STP・ARP — CPU
- 線: CoPP (ポリサー) → 制御プレーン OSPF・BGP・STP・ARP (許可分だけ)
- 線: データプレーン: ASICで転送 → CoPP (ポリサー) (装置宛・例外 (パント))

| プレーン | 内容 | 主な保護策 |
| --- | --- | --- |
| 管理 | 人や監視が装置を操作 | VTYのACL、SSH、SNMPv3、管理VRF、AAA |
| 制御 | 装置どうしの情報交換 | 認証、TTL保護、passive-interface、最大経路数 |
| データ | 利用者の通信 | ACL、uRPF、ストーム制御、QoS |
| 共通の最後の砦 | CPUに届く通信の総量 | **CoPP / CPPr / 装置内蔵のCPUキュー** |

**※ 用語**: ポリサー = 決めた速さを超えた分を、その場で捨てる / ストーム制御 = 全員宛の通信が増えすぎたら、止める機能 / VRF = 1台の中で、経路表を部屋ごとに分けること / CoPP = 機器自身のCPUに届く通信の量を、制限する機能 / TTL = ルータを通るたびに1減る数。0で捨てられる

## スライド4: CPUに届く通信の一覧: 平常時の量を知る

**要旨**: 種類ごとに「必須か」「量の上限はどれくらいか」を仕分ける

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

**※ 用語**: スヌーピング = スイッチが通信をのぞいて、必要な口を覚えること / IGMP = 端末が「この番組を見たい」とルータに伝える約束 / PIM = ルータ同士が、番組を流す道を作る約束 / BFD = 短い間隔で合図を送り、相手の故障を1秒前後で見つける / 収束 = 故障の後、全部の機器の経路がそろうまでの動き / UDLD = 片方向だけ切れた光の線を、見つける機能 / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式 / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束 / TTL = ルータを通るたびに1減る数。0で捨てられる

## スライド5: Catalyst 9000の仕組み: 内蔵のCPUキューとsystem-cpp-policy

**要旨**: 工場出荷時から有効。通信の種類ごとに32本のキューへ分け、上限を設けている

```text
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

- **Forus**: 「装置自身宛」の意味。SSH、SNMP、pingなど
- **Drop列**: 増え続けるキューが原因の入口。上の例はARPが上限を超えている
- **値は機種・版数依存**: 上の数値は形式の例。必ず実機の表示を基準にする
- **考え方**: 既定のまま使い、破棄が出たキューだけを調査。上限を上げる前に「なぜ多いか」を直す

```text
policy-map system-cpp-policy
 class system-cpp-police-forus-addr-resolution
  police rate 6000 pps
! 既定へ戻す
# cpp system-default
```

- **変更できる範囲**: クラス名は固定で、追加はできない。値だけを変更する
- **上げる条件**: 端末数の多いDIST/コアで正当なARPが多い場合など、理由を記録して実施

## スライド6: ルータでのCoPP: 自分でクラスを設計する

**要旨**: IOS XEルータはMQCと同じ書式で control-plane に適用する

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

**※ 用語**: CoPP = 機器自身のCPUに届く通信の量を、制限する機能 / BFD = 短い間隔で合図を送り、相手の故障を1秒前後で見つける / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式

## スライド7: 設定例: 測定モードで始めるCoPP

**要旨**: 全クラスを transmit にして数週間測り、その後に破棄へ切り替える

```text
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

```text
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

**※ 用語**: CoPP = 機器自身のCPUに届く通信の量を、制限する機能

## スライド8: 段階導入: 測定 → 警告 → 制限 → 定期見直し

**要旨**: CoPPは「入れた瞬間に自分が切れる」機能。コンソール接続を確保して進める

【流れ図】
1. **1 棚卸し**: 装置宛の通信と相手のIPを一覧化
2. **2 測定**: 全クラスtransmitで2〜4週間
3. **3 値の決定**: 最大値×3〜5。障害試験時の値も含める
4. **4 部分制限**: 不正クラスと既定から破棄を開始 (強調)
5. **5 全面適用**: 管理・監視クラスも制限
6. **6 見直し**: 半年ごと、または機器追加時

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

**※ 用語**: CoPP = 機器自身のCPUに届く通信の量を、制限する機能 / 収束 = 故障の後、全部の機器の経路がそろうまでの動き

## スライド9: CPU高騰時の調査: どの通信が、どこから来ているか

**要旨**: プロセス起因と割り込み(パケット)起因を最初に見分ける

【流れ図】
1. **1 使用率**: show processes cpu sorted
2. **2 種類**: プロセスか、パケット処理か
3. **3 キュー**: CPUキューの破棄が増えている種類 (強調)
4. **4 中身**: CPU宛キャプチャで送信元を特定
5. **5 遮断**: ポート停止、ACL、設定修正

```text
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

| 見えた通信 | 原因 | 対処 |
| --- | --- | --- |
| ARPが大量 | ループ、スキャン、端末の異常 | 該当ポートを停止、DAIのレート制限 |
| TTL=1 | 経路ループ、マルチキャスト機器 | 経路修正、送信側のTTL |
| SNMPが連続 | 監視の重複、全テーブル取得 | 間隔延長、SNMP viewで制限 |
| ICMPリダイレクト | 同一VLAN内の折り返し | no ip redirects |
| IGMP/mDNS | マルチキャストの過多 | スヌーピング、範囲の分割 |

**※ 用語**: DAI = うそのARPを、スイッチが見つけて捨てる機能 / スヌーピング = スイッチが通信をのぞいて、必要な口を覚えること / IGMP = 端末が「この番組を見たい」とルータに伝える約束 / TTL = ルータを通るたびに1減る数。0で捨てられる

## スライド10: CoPPと組み合わせる装置の堅牢化

**要旨**: CoPPだけでは不十分。不要な機能を止めれば、守る対象自体が減る

```text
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

> **注意**: no ip unreachables を全IFに入れると、経路MTU探索(Type3 Code4)が止まり「大きい通信だけ失敗」する。IPsecやGREが通る経路では外す

**※ 用語**: 経路MTU探索 = 途中の一番小さいMTUを、自動で調べる仕組み / MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト / CoPP = 機器自身のCPUに届く通信の量を、制限する機能 / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド11: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 対象機器 | 役割ごとの必要性 | 境界・コアは必須 |
| 方式 | 既定 / 自作 | Catalyst=既定、ルータ=自作 |
| クラス | 分類と相手の限定 | 5〜6クラス |
| 上限値 | 実測と倍率 | 最大値×3〜5 |
| 超過時 | 通す / 捨てる | CRITICALは通す |
| 監視 | 破棄数、CPU | 増加をTrap |
| 緊急解除 | 手順、権限 | コンソールで service-policy を外す |

**参考規格・資料**

- **RFC 6192**: ルータの制御プレーン保護
- **RFC 7454**: BGPの運用とセキュリティ
- **Cisco**: Control Plane Policing設定ガイド
- **Cisco**: Catalyst 9000 CPU高騰の調査手順
- **Cisco**: IOS XE Hardening Guide
