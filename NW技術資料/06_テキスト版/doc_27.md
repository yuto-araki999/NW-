# 資料27 再配布　ルーティングプロトコル間の経路交換

シードメトリック・双方向のループ・タグ・AD調整・移行手順

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 11枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: 再配布は「必要な経路だけを、印を付けて、1方向ずつ」。無条件の相互再配布は事故になる

- **境界で翻訳する**: 異なるプロトコル間で経路を渡す。属性の多くは失われる
- **フィルタが前提**: route-mapとprefix-listで許可した経路だけ渡す
- **タグで戻りを止める**: 渡すときに印を付け、逆方向で拒否する
- **2台の境界が危険**: 片方が渡した経路をもう片方が送り返しループする
- **メトリックを明示**: シード値を決め、主副の差を付ける
- **移行の道具と考える**: 恒久利用なら境界をBGPにするほうが制御しやすい

## スライド3: いつ必要か: 統合・移行・WANとの境界

**要旨**: 「なぜ全体を1つのプロトコルにしないか」を説明できる場合だけ使う

【構成図】
- 箱: 拠点LAN OSPF、拠点CE (境界)、IP-VPN BGP、DC OSPF
- 線: 拠点LAN OSPF — 拠点CE (境界) (OSPF)
- 線: 拠点CE (境界) — IP-VPN BGP (eBGP)
- 線: IP-VPN BGP — DC OSPF (eBGP → OSPF)

| 場面 | 方向 | 代替案 |
| --- | --- | --- |
| 拠点LANの経路をWANへ | OSPF → BGP | networkコマンドで集約だけ広告(**推奨**) |
| WANの経路をLANへ | BGP → OSPF | デフォルトまたは集約だけ配る(**推奨**) |
| 静的経路を社内へ | 静的 → OSPF | 必要な静的だけタグで選んで再配布 |
| 直結のセグメントを広告 | connected → OSPF | passive-interfaceでOSPFに含める(**推奨**) |
| EIGRPからOSPFへ移行 | 双方向(期間限定) | AD値を使った重ね合わせ移行 |
| 合併した会社との接続 | 双方向 | 間にeBGPを置き境界で制御 |

## スライド4: シードメトリック: 渡した先での初期値を必ず決める

**要旨**: 指定を忘れると、経路が入らない、または意図しない優先順位になる

| 渡す先 | 既定の扱い | 設計で指定する値 |
| --- | --- | --- |
| OSPF | 20 (BGPからは1)、E2 | metric 100 metric-type 1。subnetsの要否は版数で確認 |
| EIGRP | **無限大=入らない** | 帯域 遅延 信頼性 負荷 MTU (例 1000000 10 255 1 1500) |
| BGP | IGPのメトリックをMEDに引き継ぐ | route-mapでLP・コミュニティを明示 |
| RIP | 無限大=入らない | ホップ数を指定 |
| IS-IS | 0、level-2 | levelとmetricを指定 |

- **E1とE2**: E2は外部値だけで比較し、途中のコストを無視する。境界が2台以上ならE1で「近い出口」を選ばせる
- **再配布される対象**: そのプロトコルが**経路表に載せた**経路と、そのプロトコルが有効な直結経路だけ
- **iBGPの経路**: 既定ではIGPへ再配布されない(bgp redistribute-internalが必要)。原則使わない

> **注意**: BGPのフルルートをOSPFへ再配布すると、数十万のLSAで全ルータが停止しうる。redistribute maximum-prefix と route-map を必ず併用する

## スライド5: 双方向再配布のループ: 境界が2台あると起きる

**要旨**: OSPFの経路がEIGRPへ渡り、もう1台から元のOSPFへ「外部経路」として戻ってくる

【構成図】
- 箱: OSPF領域 10.1.0.0/16、境界1、境界2、EIGRP領域
- 線: OSPF領域 10.1.0.0/16 → 境界1 (① 10.1/16)
- 線: 境界1 → EIGRP領域 (② 再配布)
- 線: EIGRP領域 → 境界2 (③ 学習)
- 線: 境界2 → OSPF領域 10.1.0.0/16 (④ 逆流)

- **発生条件**: 境界2でEIGRP外部(AD170)がOSPF(110)より不利なら元の経路を使うため問題は隠れる。逆向き(EIGRP外部170の経路がOSPF外部110で届く)では**誤った側が勝つ**
- **症状**: 経路が周期的に入れ替わる、tracerouteが境界間を往復する、次善経路を通る
- **厄介な点**: 平常時は正常で、リンク断のときだけ発現することが多い

| 防止策 | 方法 | 評価 |
| --- | --- | --- |
| タグでフィルタ | 渡すときに印を付け、逆方向で拒否 | **標準。必ず入れる** |
| AD値の調整 | 外部経路のADを上げて元の経路を優先 | タグと併用 |
| prefix-listで明示 | 許可する経路を列挙 | 小規模・変化が少ない場合 |
| 境界を1台に | 単純 | 冗長性がない |
| 片方向+デフォルト | 片方はデフォルト経路だけ渡す | **最も安全。可能なら第一候補** |

## スライド6: タグによる防止: 設定例(境界1・2に同じ設定)

**要旨**: 渡した側の印(110=OSPF由来、90=EIGRP由来)を見て、戻りを拒否する

```text
route-map OSPF-TO-EIGRP deny 10
 match tag 90
route-map OSPF-TO-EIGRP permit 20
 match ip address prefix-list OSPF-NETS
 set tag 110
!
route-map EIGRP-TO-OSPF deny 10
 match tag 110
route-map EIGRP-TO-OSPF permit 20
 match ip address prefix-list EIGRP-NETS
 set tag 90
 set metric 100
 set metric-type type-1
!
router eigrp 100
 redistribute ospf 1 route-map OSPF-TO-EIGRP
  metric 1000000 10 255 1 1500
router ospf 1
 redistribute eigrp 100 subnets route-map EIGRP-TO-OSPF
 redistribute maximum-prefix 500 80
```

- **deny 10の役割**: 相手から来た印の付いた経路を渡さない。これでループが断ち切れる
- **permit 20**: 許可する範囲を限定してから印を付ける。暗黙の拒否で残りは渡らない
- **印の番号**: 番号を台帳で管理する。プロトコルのAD値と同じにすると覚えやすい
- **伝わる範囲**: OSPFの外部LSA(5/7)とEIGRPの経路にはタグが載る。BGPではコミュニティを使う
- **上限**: max-prefix 500、80%で警告。超過時は再配布を止める

## スライド7: AD値の調整: 次善経路(サブオプティマル)を防ぐ

**要旨**: タグでループは止まるが、境界ルータ自身が遠回りを選ぶ問題は残る

【構成図】
- 箱: EIGRP側の 経路X、境界1、境界2、OSPF領域
- 線: EIGRP側の 経路X — 境界1 (AD 170)
- 線: EIGRP側の 経路X — 境界2 (AD 170)
- 線: 境界1 → OSPF領域 (再配布 →)
- 線: OSPF領域 → 境界2 (OSPF外部 AD 110)

- **問題**: 境界2は経路Xを、EIGRP外部(170)とOSPF外部(110)の両方で知る。110が勝つため、直接の道ではなくOSPF側を遠回りする
- **対策**: 境界ルータだけ、OSPF外部のADを171以上に上げる
- **副作用**: 本当のOSPF外部経路も不利になる。対象を限定できる方法を選ぶ

```text
! 境界ルータのみ
router ospf 1
 distance ospf external 180
!
! 特定の経路・送信元だけ変える場合
 distance 180 0.0.0.0 255.255.255.255 ACL-EIGRP-NETS
!
# show ip route 172.20.0.0
!  Known via "eigrp 100", distance 170 を確認
```

- **確認の観点**: 境界2台それぞれで show ip route を取り、同じ経路が同じ情報源から入っているか比較する
- **EIGRP内部**: AD 90なのでOSPF(110)に負けない。問題は「再配布されて入った外部経路」で起きる

## スライド8: BGPとIGPの間: 全面的な再配布を避ける標準パターン

**要旨**: 拠点からWANへは集約、WANからLANへはデフォルト。2行の設計で済む

【構成図】
- 箱: 拠点LAN OSPF、CE1、CE2、WAN (BGP)
- 線: CE1 → 拠点LAN OSPF (既定経路 metric 10)
- 線: CE2 → 拠点LAN OSPF (metric 100)
- 線: CE1 → WAN (BGP) (10.20.16.0/20)
- 線: CE2 → WAN (BGP) (同左 +prepend)

```text
! CE1
router bgp 65020
 address-family ipv4
  network 10.20.16.0 mask 255.255.240.0
!
ip route 10.20.16.0 255.255.240.0 Null0 250
!
router ospf 1
 default-information originate metric 10
  metric-type 1
!
! デフォルトはBGPで受信したものを利用
! WAN断 → BGP経路消失 → 広告も自動停止
```

- **利点**: 拠点LANの経路数が増えない、再配布のループが構造上起きない、障害時に自動で引っ込む

- **必要な場合だけ追加**: DCなど特定の宛先を明細で使いたいときは、prefix-listで数行だけBGP→OSPFに再配布する

> **注意**: Null0の集約があると、LAN側が全断しても集約の広告は続く。拠点が1系統のL3SWなら、LAN側の経路の有無と連動させる(advertise-mapやtrack)ことを検討する

## スライド9: プロトコル移行: 並行稼働でAD値を使って切り替える

**要旨**: 例: EIGRPからOSPFへ。再配布を最小限にし、全機器で両方を動かす

【流れ図】
1. **1 調査**: 経路一覧、静的・再配布の洗い出し
2. **2 並行起動**: OSPFを全機器に追加。ADを200にして隠す
3. **3 照合**: OSPFの経路数・次ホップをEIGRPと比較
4. **4 切替**: 端から順にOSPFのADを110、EIGRPを200へ (強調)
5. **5 観察**: 1〜2週間。切戻しはADを戻すだけ
6. **6 撤去**: EIGRP停止、設定削除

```text
! 手順2: OSPFを裏で動かす
router ospf 1
 distance 200
!
! 手順4: 主役を交代 (各ルータ)
router ospf 1
 distance 110
router eigrp 100
 distance eigrp 200 210
```

- **この方法の利点**: 再配布が不要なので、境界のループやメトリックの問題が起きない
- **切替の順番**: 途中段階で一時的なループが起きうる。末端→DIST→コアの順に、短時間で進める
- **比較方法**: show ip ospf rib(版数により)や show ip route を機械的に突き合わせる
- **切戻し基準**: 「10分以内に疎通確認が終わらなければ戻す」のように先に決める

## スライド10: 確認コマンドと障害の型

**要旨**: 「渡っていない」「戻ってきている」「遠回りしている」の3つに分けて調べる

| 症状 | 確認 | 原因と対処 |
| --- | --- | --- |
| 相手側に経路が出ない | show ip protocols、show route-map | シードメトリック未指定、prefix-listの暗黙拒否、元の経路が経路表にない |
| 一部だけ出ない | show ip prefix-list detail | 長さ指定(ge/le)の漏れ、旧版のsubnets抜け |
| 経路が揺れる | show ip route で経過時間が短い | 再配布ループ。タグの有無を確認 |
| 遠回りする | traceroute、show ip route | 境界のAD値 |
| タグが付かない | show ip ospf database external | route-mapのset漏れ、NSSAの7→5変換 |
| 経路数の急増 | ログ、show ip route summary | フィルタ漏れ。maximum-prefixで停止 |

```text
# show ip route 172.20.0.0 | include via|Tag|distance
# show route-map EIGRP-TO-OSPF        ! ヒット数を確認
# show ip ospf database external 172.20.0.0 | include Tag|Metric
```

## スライド11: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 必要性 | networkや集約で代替できないか | 拠点は再配布なし |
| 方向 | 片方向か双方向か | WAN→LANは既定経路のみ |
| 対象経路 | prefix-listで限定 | 許可リスト方式 |
| タグ | 番号と拒否規則 | OSPF=110、EIGRP=90 |
| メトリック | シード値、E1/E2 | 主10、副100、E1 |
| AD値 | 境界のみ変更 | OSPF外部=180 |
| 上限 | maximum-prefix | 想定の2倍、80%警告 |

**参考規格・資料**

- **RFC 2328 / 3101**: OSPF外部経路 / NSSA
- **RFC 7868**: EIGRP(参考情報)
- **Cisco**: Redistributing Routing Protocols
- **Cisco**: Protocol-Independent Routing設定ガイド
