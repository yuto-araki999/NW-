# 資料26 ルートマップとPBR

評価順・match/set・BGP/再配布での使い方・ポリシーベースルーティング設計

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 12枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: ルートマップは「条件と処理の並び」。PBRはそれを転送に使い、宛先以外で経路を決める

- **if-then-elseの並び**: 番号順に評価し、一致した時点で終わる
- **最後は暗黙の拒否**: 経路制御では「渡さない」、PBRでは「通常の経路表で転送」
- **用途は3つ**: 再配布、BGPの方針、PBR
- **PBRは例外処理**: 経路表に見えないため、乱用すると障害解析が難しくなる
- **必ず監視と連動**: 次ホップが死んでも送り続けるのを track で防ぐ
- **代替を先に検討**: VRF、SD-WAN、BGP属性で実現できないか確認する

**※ 用語**: 再配布 = ある方式で覚えた経路を、別の方式へ伝えること / ルートマップ = 条件に合う経路だけ、値を変えたり止めたりする書き方 / PBR = 宛先ではなく、送信元などの条件で道を決めること / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド3: ルートマップの評価規則: 並び・AND/OR・continue

**要旨**: 読み間違えやすい3点を押さえると、既存設定の解読が速くなる

【流れ図】
1. **permit 10**: match A かつ match B / → set X を適用して終了
2. **一致しない**: 次の番号へ
3. **deny 20**: match C / → 対象から除外して終了 (強調)
4. **一致しない**: 次の番号へ
5. **permit 30**: matchなし=すべて一致
6. **末尾**: どれにも合わない → 拒否

| 書き方 | 意味 | 例 |
| --- | --- | --- |
| matchを1行に並べる | **OR** (どれか) | match ip address prefix-list A B |
| matchを複数行 | **AND** (すべて) | match tag 110 / match ip address … |
| matchなし | すべて一致 | 最後の permit 100 に使う |
| 参照先のACLがdeny | 「一致しない」扱いで次へ | 拒否ではない点に注意 |
| set なしの permit | 変更せず許可 | 経路フィルタとして使う |
| continue | 一致後も指定番号へ続ける | 複数の属性を段階的に付与 |

- **存在しないACL/prefix-list**: 参照先が未定義だと「すべて一致」になることが多い。名前の打ち間違いが全許可事故になる
- **番号の間隔**: 10刻みで後から挿入できるようにする
- **説明**: description を各番号に書ける

**※ 用語**: ルートマップ = 条件に合う経路だけ、値を変えたり止めたりする書き方

## スライド4: 用途別の動き: 同じ書式でも「拒否」の意味が変わる

**要旨**: 適用先によって使えるmatch/setも異なる

| 適用先 | permitの意味 | deny・不一致の意味 | 主なmatch | 主なset |
| --- | --- | --- | --- | --- |
| 再配布 | 経路を渡す | 渡さない | prefix-list、tag、interface | metric、metric-type、tag |
| BGP neighbor in/out | 受信・広告する | 破棄・広告しない | prefix-list、as-path、community | local-preference、as-path prepend、MED、community |
| BGP network / aggregate | 属性を付けて生成 | — | — | origin、community |
| PBR | setの指定先へ転送 | **経路表で通常転送** | ACL、length | ip next-hop、vrf、interface、dscp |
| default-information | 条件成立時だけ広告 | 広告しない | prefix-list | metric |

- **ACLとprefix-list**: 経路の選別にはprefix-list(長さを正確に指定できる)、パケットの選別にはACLを使う

- **確認**: show route-map で番号ごとのヒット数(経路数/パケット数)が見える。0のままの番号は設計か条件の誤り

**※ 用語**: 再配布 = ある方式で覚えた経路を、別の方式へ伝えること / ルートマップ = 条件に合う経路だけ、値を変えたり止めたりする書き方 / PBR = 宛先ではなく、送信元などの条件で道を決めること

## スライド5: prefix-listの書き方: 長さの範囲を正確に指定する

**要旨**: ge/leを付けないと「完全一致」。ACLで経路を絞ると意図しない長さまで許可しやすい

| 記述 | 一致するもの | 一致しないもの |
| --- | --- | --- |
| permit 10.20.0.0/16 | 10.20.0.0/16 だけ | 10.20.1.0/24 |
| permit 10.20.0.0/16 le 24 | /16〜/24で10.20.x.x | 10.20.1.0/25 |
| permit 10.0.0.0/8 ge 24 le 24 | 10.x.x.0/24だけ | 10.1.0.0/16 |
| permit 0.0.0.0/0 | デフォルト経路だけ | それ以外すべて |
| permit 0.0.0.0/0 le 32 | すべて | — |
| deny 0.0.0.0/0 ge 25 | /25以上の細かい経路を拒否 | /24以下 |

```text
ip prefix-list SITE-OUT seq 5
  permit 10.20.16.0/20
!
ip prefix-list WAN-IN seq 5
  deny 10.20.16.0/20 le 32
ip prefix-list WAN-IN seq 10
  permit 0.0.0.0/0
ip prefix-list WAN-IN seq 20
  permit 10.0.0.0/8 le 24
!
# show ip prefix-list detail
```

> **設計**: 受信側では「自分のアドレスを拒否 → 必要なものを許可」の順に書く。自拠点の経路が網を回って戻る事故を防げる

## スライド6: BGPでの利用例: 主副制御とコミュニティによる方針付け

**要旨**: 受信時に印(コミュニティ)を付け、送信時は印だけを見て判断すると設定が増えない

```text
ip bgp-community new-format
ip community-list standard CUST permit 65010:100
!
route-map FROM-ISP-A permit 10
 description Primary: prefer
 match ip address prefix-list WAN-IN
 set local-preference 200
 set community 65010:200 additive
!
route-map TO-ISP-B permit 10
 match community CUST
 set as-path prepend 65010 65010 65010
!
router bgp 65010
 address-family ipv4
  neighbor 198.51.100.1 route-map FROM-ISP-A in
  neighbor 203.0.113.1 route-map TO-ISP-B out
  neighbor 203.0.113.1 send-community both
```

- **コミュニティ設計**: 65010:100=自社経路、:200=A社から受信、:300=B社から受信、のように意味を決めて台帳化
- **additive**: 付けないと既存のコミュニティが置き換わる
- **send-community**: 既定では送られない。iBGP側にも必要
- **予約値**: no-export(隣のASから先へ出さない)、blackhole 65535:666(RFC 7999)
- **反映**: soft reconfigurationかroute refreshで。全断するハードリセットは避ける

**※ 用語**: iBGP = 同じASの中で話すBGP / ルートマップ = 条件に合う経路だけ、値を変えたり止めたりする書き方

## スライド7: PBRとは: 宛先ではなく送信元やアプリで次ホップを選ぶ

**要旨**: 経路表より前に評価される。入力IFに適用し、一致した通信だけ別の道へ流す

【構成図】
- 箱: 来訪者VLAN、業務VLAN、L3SW PBR適用、安価な回線、業務回線
- 線: 来訪者VLAN → L3SW PBR適用
- 線: 業務VLAN → L3SW PBR適用
- 線: L3SW PBR適用 → 安価な回線 (PBR)
- 線: L3SW PBR適用 → 業務回線 (経路表)

| 典型的な用途 | 条件 | 代替案 |
| --- | --- | --- |
| 来訪者だけ別回線 | 送信元サブネット | **VRF分離** |
| 特定SaaSを直接出す | 宛先ACL、FQDN | SD-WAN、PAC |
| Webだけプロキシ装置へ | TCP80/443 | WCCP、明示プロキシ |
| 特定通信をFWへ | 送信元+宛先 | VRF、ゾーン設計 |
| 回線の使い分け | DSCP | SD-WAN、PfR |

- **適用位置**: 受信するIF(SVI)に ip policy route-map を設定。装置自身が出す通信には ip local policy を使う
- **片方向しか制御しない**: 戻りは相手側の経路次第。FWやNATを挟むなら戻りも同じ道になるか確認
- **ハードウェア処理**: Catalystでは対応するmatch/setだけがハードで処理される。length条件や一部のsetはCPU処理になりうる
- **ACLのdeny**: PBRでは「この通信は通常転送」という意味。社内宛を先にdenyで除外するのが定石

**※ 用語**: DSCP = 優先度を表す、IPの見出しの印 / SVI = VLANに付ける仮想のIF。interface Vlan10 のこと / ルートマップ = 条件に合う経路だけ、値を変えたり止めたりする書き方 / PBR = 宛先ではなく、送信元などの条件で道を決めること / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド8: set の種類と優先順位: next-hop と default next-hop の違い

**要旨**: 「必ず曲げる」か「経路がないときだけ曲げる」かで命令が異なる

| set | 動作 | 使う場面 |
| --- | --- | --- |
| ip next-hop <IP> | 経路表より優先して転送。直結の隣であること | 標準 |
| ip next-hop verify-availability … track | 監視で正常なときだけ使う | **本番では必須** |
| ip next-hop recursive | 直結でない宛先を経路表で解決 | 離れた装置へ誘導 |
| ip default next-hop | 明示的な経路がない(既定経路しかない)ときだけ使う | 社内宛を通常転送したいとき |
| interface | 出力IFを指定 | トンネル。Ethernetでは避ける |
| vrf | 別のVRFの経路表で検索 | VRFへの引き渡し |
| ip dscp / precedence | 優先度の書き換え | 分類。通常はMQCを使う |

> **注意**: setの対応はCatalystの機種・ライセンス・SDMテンプレートに依存する。非対応の組み合わせは「設定は入るが効かない」「CPU処理になる」ことがあるため、適用後にshow platform系で確認する

**※ 用語**: VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド9: PBR設定例: 来訪者は安価な回線へ、社内宛は通常転送

**要旨**: 次ホップ監視と「社内宛の除外」を必ず入れる

```text
ip access-list extended PBR-GUEST
 remark internal -> normal routing
 10 deny   ip any 10.0.0.0 0.255.255.255
 20 deny   ip any 172.16.0.0 0.15.255.255
 30 permit ip 10.20.150.0 0.0.0.255 any
!
ip sla 10
 icmp-echo 192.0.2.1 source-interface Vlan901
 frequency 5
ip sla schedule 10 life forever start now
track 10 ip sla 10 reachability
 delay down 10 up 30
!
route-map PBR-GUEST permit 10
 match ip address PBR-GUEST
 set ip next-hop verify-availability 192.0.2.1 10 track 10
!
interface Vlan150
 ip policy route-map PBR-GUEST
```

- **30行目だけが曲がる**: 10・20は「社内宛は通常の経路表」という意味。実際に社内へ届かせないためのフィルタは別のACLで行う
- **監視**: 192.0.2.1が落ちるとsetが無効になり、経路表(業務回線)で転送される。それを許さないなら、次のsetにNull0相当を置くか出口で拒否
- **番号の10**: verify-availabilityの後の数字は候補の順番。複数並べて主副にできる
- **確認**: show route-map PBR-GUEST のカウンタ、show ip policy、show track 10
- **CPU**: debug ip policy は本番で使わない

**※ 用語**: Null0 = 入れた物を捨てる、仮想のIF。機器の中のごみ箱 / ルートマップ = 条件に合う経路だけ、値を変えたり止めたりする書き方 / PBR = 宛先ではなく、送信元などの条件で道を決めること

## スライド10: PBRを使わずに済ませる: VRF・SD-WANとの比較

**要旨**: 例外が3つを超えたら構造を見直す。設定は動いても引き継げなくなる

| 観点 | PBR | VRF | SD-WAN |
| --- | --- | --- | --- |
| 分ける単位 | ACLで書ける条件 | IF・VLAN単位 | アプリ・FQDN・品質 |
| 見えやすさ | 経路表に出ない | VRFごとに経路表がある | 管理画面で可視化 |
| 戻り通信 | 別途設計 | 同じVRF内で対称 | トンネルで対称にしやすい |
| 冗長 | trackを自作 | 通常の動的経路 | 品質を見て自動 |
| 設定箇所 | 経由する全機器 | 境界を通る全機器 | コントローラで一括 |
| 費用 | なし | ライセンスを要する機種あり | 製品・運用費 |
| 向く場面 | 1〜2個の例外、期間限定 | 恒久的な網の分離 | 多拠点・複数回線 |

> **設計**: 設計書にはPBRを「経路図とは別の例外表」として載せる。対象、条件、適用IF、次ホップ、監視、廃止予定日の6項目を必須にする

**※ 用語**: PBR = 宛先ではなく、送信元などの条件で道を決めること / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド11: 切り分け: 曲がらない・曲がりすぎる・戻ってこない

**要旨**: カウンタが増えているかどうかで、条件の問題か転送の問題かに分かれる

【流れ図】
1. **1 適用**: show ip policy で受信IFに付いているか
2. **2 一致**: show route-map のパケット数が増えるか (強調)
3. **3 監視**: show track で Up か
4. **4 隣接**: 次ホップのARPが解決済みか
5. **5 戻り**: 相手側の経路、NATの戻り

| 症状 | 原因 | 対処 |
| --- | --- | --- |
| カウンタが0 | 出力側IFに適用、ACLの送信元・宛先が逆 | 受信IFに適用、ACL修正 |
| 一致するが曲がらない | 次ホップが直結でない、track down | recursiveか直結の次ホップ、監視先確認 |
| 社内通信まで曲がる | 除外のdenyがない | 社内宛を先頭でdeny |
| tracerouteだけ通常経路 | 装置自身の通信は対象外 | 端末から実行、local policy |
| CPUが上がる | ハード非対応の条件 | matchを単純化、対応表を確認 |
| 片方だけ通信不可 | 戻りが別のFWへ | 送信元NAT、対称経路の設計 |

**※ 用語**: ルートマップ = 条件に合う経路だけ、値を変えたり止めたりする書き方

## スライド12: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 用途 | 再配布 / BGP / PBR | 命名: RD- / BGP- / PBR- |
| 評価順 | 番号、deny、末尾 | 10刻み、末尾の扱いを明記 |
| 経路選別 | prefix-list | ge/leを必ず確認 |
| PBR対象 | 条件、除外 | 社内宛を先に除外 |
| 監視 | track、遅延 | 5秒、断10/復帰30 |
| 戻り経路 | 相手側の対応 | NATまたは対称 |
| 期限 | 例外の見直し時期 | 半年ごと |

**参考規格・資料**

- **Cisco**: Route-Maps for IP Routing Protocol Redistribution
- **Cisco**: Policy-Based Routing設定ガイド
- **RFC 1997 / 8092**: BGPコミュニティ / ラージコミュニティ
- **RFC 7999**: BLACKHOLEコミュニティ

**※ 用語**: 再配布 = ある方式で覚えた経路を、別の方式へ伝えること / PBR = 宛先ではなく、送信元などの条件で道を決めること
