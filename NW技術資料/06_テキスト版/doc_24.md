# 資料24 OSPF

隣接・LSA・エリア設計・コスト・集約・認証・収束調整・切り分け

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 12枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: OSPFの安定は「小さく分ける・集約する・受動IFを徹底する」で決まる

- **リンク状態型**: 全員が同じ地図(LSDB)を持ち、各自が最短経路を計算する
- **エリア0が中心**: 他のエリアは必ずエリア0に接する
- **ABRで集約**: エリアの揺れを外に出さない唯一の場所
- **端末側はpassive**: 隣接を作らず、経路だけ広告する
- **コスト基準を変更**: 既定100Mbpsでは高速回線の差がつかない
- **隣接条件を覚える**: エリア、タイマー、マスク、MTU、認証、ネットワーク種別

**※ 用語**: MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト / ABR = OSPFで、エリアとエリアの境目にいるルータ

## スライド3: 動作の流れ: Helloから経路計算まで

**要旨**: 隣接がFULLになるまでの段階を知ると、止まっている場所から原因が分かる

【やり取りの図: 登場者 = R1、R2】
1. R1 → R2: Hello (224.0.0.5、10秒ごと)
2. R2 → R1: Hello に R1 のIDが載る → 2-Way
3. R1 → R2: DBD: 持っているLSAの目次を交換 (ExStart/Exchange)
4. R2 → R1: LSR: 足りないLSAを要求 (Loading)
5. R1 → R2: LSU: LSA本体を送信
6. R2 → R1: LSAck → FULL
7. (R1の中) SPF計算 → 経路表へ

| 止まる状態 | 主な原因 |
| --- | --- |
| 出てこない | エリア・タイマー・マスク・認証の不一致、passive、ACL、別サブネット |
| Init | 片方向。相手に自分のHelloが届かない |
| 2-Way | DROther同士なら正常。優先度が全員0なら異常 |
| ExStart / Exchange | **MTU不一致**、ルータID重複 |
| Loading | LSA破損、欠落 |
| FULLだが経路なし | ネットワーク種別の不一致、フィルタ、AD値 |

> **設計**: 認証や暗号化の追加でMTUが変わる区間(トンネル等)はExStartで止まりやすい。ip ospf mtu-ignore は応急処置。MTUを合わせるのが正しい対処

**※ 用語**: LSA = OSPFで配り合う、地図の部品 / AD値 = 経路の覚え方ごとの信頼度。小さい方を使う / MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト

## スライド4: ネットワーク種別とDR: 機器間はpoint-to-pointにする

**要旨**: 2台しかいない区間でDRを選ぶのは無駄。収束も遅くなる

| 種別 | DR/BDR | Hello/Dead | 既定の対象 | 設計 |
| --- | --- | --- | --- | --- |
| broadcast | あり | 10/40 | Ethernet | 3台以上が同居するセグメントのみ |
| point-to-point | なし | 10/40 | シリアル、GRE | **/31の機器間リンクは明示設定** |
| point-to-multipoint | なし | 30/120 | 手動 | DMVPNのフェーズ3など |
| non-broadcast | あり | 30/120 | 旧FR/ATM | 新規では使わない |
| loopback | — | — | Loopback | /32で広告される |

- **DRの選出**: 優先度(0〜255、既定1)→ ルータIDの大きいほう。**先に決まると交代しない**
- **DRの役割**: 全員がDRとだけFULLになり、LSAの重複を減らす。224.0.0.6宛
- **優先度0**: DRにしたくない装置(小型ルータ、FW)に設定
- **不一致の症状**: 片方がp2p、片方がbroadcastだと、FULLなのに経路が入らない

```text
interface TenGigabitEthernet1/1/1
 no switchport
 ip address 10.255.1.0 255.255.255.254
 ip ospf network point-to-point
 ip ospf 1 area 0
```

- **有効化の方法**: networkコマンドよりIF直接指定(ip ospf 1 area 0)が分かりやすく、意図しないIFを含まない

**※ 用語**: 収束 = 故障の後、全部の機器の経路がそろうまでの動き / LSA = OSPFで配り合う、地図の部品

## スライド5: LSAの種類とエリア種別: 何を通し、何を止めるか

**要旨**: 末端のエリアほど受け取る情報を減らし、機器の負荷と影響範囲を小さくする

| LSA | 作成者 | 内容 | 届く範囲 |
| --- | --- | --- | --- |
| 1 Router | 全ルータ | 自分のリンクとコスト | エリア内 |
| 2 Network | DR | 同一セグメントのルータ一覧 | エリア内 |
| 3 Summary | ABR | 他エリアの経路 | エリア間 |
| 4 ASBR Summary | ABR | ASBRの場所 | エリア間 |
| 5 External | ASBR | 外部経路(再配布) | 全域(スタブ除く) |
| 7 NSSA External | NSSA内ASBR | 外部経路。ABRで5に変換 | NSSA内 |

| エリア種別 | 3 | 5 | 7 | 使う場面 |
| --- | --- | --- | --- | --- |
| 標準 | ○ | ○ | — | バックボーン、中継 |
| Stub | ○ | ×→既定 | — | 末端拠点 |
| Totally Stubby | ×→既定 | ×→既定 | — | 出口が1か所の拠点(ABRで no-summary) |
| NSSA | ○ | × | ○ | 末端だが外部接続を持つ |
| Totally NSSA | ×→既定 | ×→既定 | ○ | 同上+経路を最小化 |

- **設定の一致**: エリア種別はエリア内の全ルータで一致しないと隣接しない
- **Totally Stubbyの弱点**: 出口が2つある場合、ABRまでの近さだけで選び、宛先に最適な側とは限らない
- **外部経路の型**: E2(既定)は外部メトリックのみ、E1は途中のコストも加算。出口が複数あるならE1

**※ 用語**: 再配布 = ある方式で覚えた経路を、別の方式へ伝えること / メトリック = 経路の遠さを表す数 / ABR = OSPFで、エリアとエリアの境目にいるルータ / LSA = OSPFで配り合う、地図の部品

## スライド6: エリア設計: まず1エリアで足りるか、次に集約できる単位か

**要旨**: 「50台まで」という古い上限より、集約と障害範囲を理由に分ける

【構成図】
- 箱: Core1、Core2、ABR 東棟、ABR 西棟、ABR DC、L3アクセス、L3アクセス、リーフ
- 線: Core1 — Core2
- 線: Core1 — ABR 東棟
- 線: Core2 — ABR 東棟
- 線: Core1 — ABR 西棟
- 線: Core2 — ABR 西棟
- 線: Core1 — ABR DC
- 線: Core2 — ABR DC
- 線: ABR 東棟 — L3アクセス (Area 10)
- 線: ABR 西棟 — L3アクセス (Area 20)
- 線: ABR DC — リーフ (Area 30)

| 規模 | 推奨 |
| --- | --- |
| ルータ・L3SW 〜50台 | Area 0のみ |
| 50〜300台、棟・拠点に分かれる | 棟ごとにエリア。ABRで集約 |
| WAN越し多数拠点 | WANはBGP、拠点内だけOSPF |
| 合併・別組織 | 別プロセスまたはBGPで接続 |

- **ABRの負荷**: 1台のABRが受け持つエリアは3つ程度まで
- **ABRの冗長**: 2台のABR間にエリア内リンクを持たせ、集約による迂回失敗を防ぐ

- **Virtual Link**: エリア0に直結できないエリアの応急策。恒久利用は避ける
- **アドレスとの整合**: エリア=連続したアドレスの塊。ここがずれていると集約できない

**※ 用語**: ABR = OSPFで、エリアとエリアの境目にいるルータ

## スライド7: コスト設計: 基準帯域を変更し、主経路と予備経路を明確にする

**要旨**: 既定の基準は100Mbpsのため、100M・1G・10G・100Gがすべてコスト1になる

| 速度 | 既定 (100M) | 基準 100Gbps (100000) | 基準 1Tbps (1000000) |
| --- | --- | --- | --- |
| 100M | 1 | 1000 | 10000 |
| 1G | 1 | 100 | 1000 |
| 10G | 1 | 10 | 100 |
| 25G | 1 | 4 | 40 |
| 100G | 1 | 1 | 10 |
| 400G | 1 | 1 | 2 (切捨て) |

```text
router ospf 1
 auto-cost reference-bandwidth 1000000
!
interface TenGigabitEthernet1/1/2
 description Backup path
 ip ospf cost 1000
!
# show ip ospf interface brief
# show ip route ospf
```

- **全台一斉に**: 基準帯域は全ルータで同じ値にする。混在中は経路が片寄るため作業時間を決めて実施
- **EtherChannel**: 束の合計帯域で自動計算される。1本切れるとコストが上がり経路が変わることがある。固定したければ手動指定

- **主副の差**: 2倍以上の差をつけ、意図を図に書く
- **往復をそろえる**: 両端のIFで同じコストにする。片側だけ変えると非対称になる
- **max-metric**: 保守前に max-metric router-lsa で迂回させ、無停止で切り離す

**※ 用語**: 非対称経路 = 行きと帰りで、違う道を通ること / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド8: 経路集約とデフォルト経路の配布

**要旨**: 集約はABRとASBRだけ。デフォルトは「本当に出口がある」装置から条件付きで出す

```text
router ospf 1
 router-id 10.255.0.1
 ! ABR: エリア間集約
 area 10 range 10.10.0.0 255.255.0.0
 ! ASBR: 外部経路の集約
 summary-address 172.16.0.0 255.240.0.0
 ! 出口: デフォルトを広告
 default-information originate metric 10
  metric-type 1
 ! 末端エリア
 area 20 stub no-summary
```

- **集約の効果**: エリア10内のリンクが揺れても、他エリアでは再計算が起きない
- **集約の副作用**: 集約範囲の一部が切れてもABRは広告を続ける。2台のABR間の横の経路が必要
- **条件付き広告**: alwaysを付けなければ、自分がデフォルト経路を持つときだけ広告する。出口の静的経路をIP SLAと連動させれば自動で引っ込む
- **主副の出口**: metric 10と100で差をつける。E1なら内部コストも加味される
- **ルータID**: 必ず手動で固定。Loopback0と同じ値

> **設計**: エリア内ではLSAのフィルタや集約はできない(地図が全員同じである必要がある)。制御したい境界にABRを置くのがOSPFの設計思想

**※ 用語**: 経路集約 = 続いた範囲の経路を、短い1行にまとめて伝えること / IP SLA = 機器が自分で、到達性や遅れを測る機能 / ABR = OSPFで、エリアとエリアの境目にいるルータ / LSA = OSPFで配り合う、地図の部品

## スライド9: 安全性と隣接の限定: 認証・passive・TTL保護

**要旨**: OSPFは隣接さえできれば経路を注入できてしまう。端末ポートに出さないことが第一

```text
key chain OSPF-KEY
 key 1
  key-string <共有鍵>
  cryptographic-algorithm hmac-sha-256
!
router ospf 1
 passive-interface default
 no passive-interface Te1/1/1
 no passive-interface Te1/1/2
 ttl-security all-interfaces
!
interface TenGigabitEthernet1/1/1
 ip ospf authentication key-chain OSPF-KEY
!
# show ip ospf interface Te1/1/1
```

- **passive default**: 全IFを止めて必要なものだけ開ける。端末VLANでHelloを出さない
- **HMAC-SHA**: RFC 5709。MD5や平文認証は使わない
- **鍵の更新**: 鍵チェーンに2つ目を入れ、送受信期間を重ねて無停止で交換する。時刻同期が前提
- **TTL保護**: 直結以外からのOSPFを破棄。Virtual Linkとは別設定
- **OSPFv3**: IPv6はIPsecまたは認証トレーラ(RFC 7166)
- **max-lsa**: 再配布事故による大量LSAから装置を守る

**※ 用語**: TTL = ルータを通るたびに1減る数。0で捨てられる / HA = 2台で組み、片方が壊れても続ける構成 / 再配布 = ある方式で覚えた経路を、別の方式へ伝えること / LSA = OSPFで配り合う、地図の部品

## スライド10: 収束の高速化: 検知 → 伝搬 → 計算 → 書込みの4段階

**要旨**: 時間の大半は「検知」。Helloを短くするよりBFDか直結の光リンクを使う

【流れ図】
1. **検知**: リンク断=即時 / Hello=40秒 / BFD=150ms〜1秒 (強調)
2. **伝搬**: LSA生成の待ち時間 / (スロットル)
3. **計算**: SPF。現在の機器なら数十ms
4. **書込み**: FIB更新。経路数に比例
5. **事前計算**: LFA/rLFAで迂回先を用意

```text
router ospf 1
 timers throttle spf 50 200 5000
 timers throttle lsa 50 200 5000
 timers lsa arrival 100
 bfd all-interfaces
 fast-reroute per-prefix enable
   prefix-priority low
 nsf ietf
!
interface Te1/1/1
 bfd interval 300 min_rx 300 multiplier 3
 carrier-delay msec 0
```

- **スロットルの意味**: 初回は50msで即計算、連続する場合は待ちを伸ばしてCPUを守る
- **Hello短縮**: 1/4秒程度まで。サブ秒Helloは推奨しない
- **NSFとの両立**: SSO構成ではBFDの検知時間を切替時間より長くする
- **目標値**: 装置断・リンク断で1秒以内。全リンクでping 100ms間隔の実測を取る

**※ 用語**: BFD = 短い間隔で合図を送り、相手の故障を1秒前後で見つける / SSO = 待機側へ、状態を引き継いで切り替える機能 / 収束 = 故障の後、全部の機器の経路がそろうまでの動き / LSA = OSPFで配り合う、地図の部品

## スライド11: 設定の全体例と確認の順序

**要旨**: DISTに置くABRの例。確認は「隣接 → LSDB → 経路表 → 転送」の順

```text
interface Loopback0
 ip address 10.255.0.11 255.255.255.255
 ip ospf 1 area 0
interface Vlan120
 ip address 10.10.120.1 255.255.255.0
 ip ospf 1 area 10
interface TenGigabitEthernet1/1/1
 ip address 10.255.1.1 255.255.255.254
 ip ospf network point-to-point
 ip ospf 1 area 0
!
router ospf 1
 router-id 10.255.0.11
 auto-cost reference-bandwidth 1000000
 passive-interface default
 no passive-interface TenGigabitEthernet1/1/1
 area 10 range 10.10.0.0 255.255.0.0
 log-adjacency-changes detail
```

| 確認 | コマンド | 見るところ |
| --- | --- | --- |
| 隣接 | show ip ospf neighbor | FULL/ - (p2p)、数 |
| IF | show ip ospf interface brief | エリア、コスト |
| LSDB | show ip ospf database | LSA数、ルータID |
| 経路 | show ip route ospf | O / O IA / O E1,E2 |
| 計算回数 | show ip ospf statistics | SPFが頻発していないか |
| 転送 | show ip cef <宛先> | 出口IF |
| ログ | OSPF-5-ADJCHG | 切断理由 |

**※ 用語**: ABR = OSPFで、エリアとエリアの境目にいるルータ / LSA = OSPFで配り合う、地図の部品

## スライド12: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| エリア | 数、境界、種別 | Area 0 + 棟別、Totally Stubby |
| ルータID | Loopback0の採番 | 10.255.0.x |
| コスト | 基準帯域、主副差 | 1Tbps、予備は10倍 |
| 集約 | ABRでの範囲 | エリア=/16 |
| 隣接 | p2p、passive default | 機器間/31 |
| 認証 | 方式、鍵の更新周期 | HMAC-SHA-256、年1回 |
| 収束 | BFD、スロットル | 300ms×3、50/200/5000 |

**参考規格・資料**

- **RFC 2328**: OSPFv2
- **RFC 5340 / 5838**: OSPFv3 / アドレスファミリ
- **RFC 3101**: NSSA
- **RFC 5709**: HMAC-SHA認証
- **RFC 5286**: LFA(高速迂回)
- **Cisco**: IP Routing: OSPF設定ガイド

**※ 用語**: ABR = OSPFで、エリアとエリアの境目にいるルータ / BFD = 短い間隔で合図を送り、相手の故障を1秒前後で見つける / 収束 = 故障の後、全部の機器の経路がそろうまでの動き / HA = 2台で組み、片方が壊れても続ける構成
