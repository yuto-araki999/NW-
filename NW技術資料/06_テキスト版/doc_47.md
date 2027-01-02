# 資料47 DMVPN

mGRE・NHRP・フェーズ1〜3・ルーティング・デュアルハブ・FVRF・拡張性・切り分け

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 12枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: DMVPNは「ハブの設定を変えずに拠点を増やし、必要なときだけ拠点間を直結する」仕組み

- **4つの部品**: mGRE、NHRP、動的ルーティング、IPsec
- **拠点の追加が容易**: ハブは相手を個別に設定しない。拠点側だけで完結
- **フェーズ3を選ぶ**: ハブで経路を集約でき、拠点間も直接通信できる
- **外側はVRFで分ける**: FVRFにすれば再帰とデフォルト経路の問題が消える
- **ハブは2台以上**: 別回線・別DC。トンネル網も2つに分けると分かりやすい
- **上限を見積もる**: 隣接数、暗号性能、マルチキャスト複製

**※ 用語**: 再帰的な経路 = 次の渡し先を、もう一度経路表で調べ直すこと / NHRP = 相手の拠点の、本当のIPを聞く仕組み / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド3: なぜDMVPNか: フルメッシュの設定量が爆発する

**要旨**: 拠点数nに対し、個別のトンネルは n(n−1)/2 本必要になる

【グラフ】必要なトンネル設定数 (50拠点の場合)
| 項目 | 本 |
| --- | --- |
| フルメッシュ (個別) | 1225 |
| ハブ&スポーク (個別) | 50 |
| DMVPN (設定数) | 51 |

| 観点 | 個別IPsec | DMVPN | SD-WAN |
| --- | --- | --- | --- |
| 拠点追加 | ハブ側も変更 | **拠点側だけ** | 管理画面で登録 |
| 拠点間の直接通信 | 個別に設定 | 自動で生成 | 自動 |
| 動的IPの拠点 | 工夫が必要 | 標準で対応 | 標準で対応 |
| 品質での経路選択 | 不可 | 不可(別機能) | 可能 |
| 集中管理 | なし | なし(自動化ツール併用) | あり |
| 費用 | 装置のみ | 装置のみ | ライセンス |

> **設計**: DMVPNのトンネル設定は「ハブ1つ+各拠点1つ」。ハブの設定は拠点が増えても変わらない。すでにCiscoルータが揃っていて、費用を抑えて多拠点化したい場合に適する

## スライド4: 仕組み: NHRPが「内側IP → 外側IP」の電話帳になる

**要旨**: 拠点は起動時にハブへ登録し、他拠点の外側IPをハブに聞く

【やり取りの図: 登場者 = 拠点A (スポーク)、ハブ (NHS)、拠点B (スポーク)】
1. 拠点A (スポーク) → ハブ (NHS): NHRP登録: 172.16.0.11 = 203.0.113.11
2. 拠点B (スポーク) → ハブ (NHS): NHRP登録: 172.16.0.12 = 198.51.100.12
3. 拠点A (スポーク) → ハブ (NHS): 最初のデータはハブ経由
4. ハブ (NHS) → 拠点A (スポーク): リダイレクト: 直接行けます
5. 拠点A (スポーク) → 拠点B (スポーク): 解決要求 (ハブ経由で転送)
6. 拠点B (スポーク) → 拠点A (スポーク): 解決応答 + IPsec確立
7. 拠点A (スポーク) → 拠点B (スポーク): 以後は直接通信

| 部品 | 役割 |
| --- | --- |
| mGRE | 1つのトンネルIFで多数の相手。宛先を固定しない |
| NHRP | 内側と外側のIPの対応を登録・照会 |
| NHS / NHC | ハブ=サーバ、拠点=クライアント |
| IPsecプロファイル | トンネルを自動で暗号化 |
| ルーティング | EIGRP、BGP、OSPF |

> **設計**: 拠点間の直接トンネルは通信がなくなると自動で消える(NHRPの保持時間。例 300〜600秒)。常設ではないため、拠点側ルータの性能を抑えられる

**※ 用語**: NHRP = 相手の拠点の、本当のIPを聞く仕組み

## スライド5: フェーズ1・2・3の違い: 新規はフェーズ3

**要旨**: 拠点間直結と経路集約を両立できるのがフェーズ3

| 観点 | フェーズ1 | フェーズ2 | フェーズ3 |
| --- | --- | --- | --- |
| 拠点のトンネル | GRE (1対1) | mGRE | mGRE |
| 拠点間の直結 | 不可(ハブ経由) | 可能 | 可能 |
| 拠点の経路 | デフォルト・集約でよい | **全拠点の明細が必要** | **集約だけでよい** |
| 次ホップ | ハブ | 相手拠点を保持 | ハブ。NHRPが上書き |
| ハブの設定 | — | next-hop-selfを外す | ip nhrp redirect |
| 拠点の設定 | — | — | ip nhrp shortcut |
| 階層化 | 不可 | 制約が多い | 可能 |
| 向く規模 | 小 | 既存網の維持 | **標準** |

- **フェーズ3の動き**: 拠点は集約経路に従いハブへ送る → ハブが「近道がある」と通知 → 拠点が解決し、CEF/経路表にNHRPの経路(H)を追加
- **確認**: show ip route nhrp に H または % 付きの経路が出る
- **移行**: フェーズ2→3はハブと拠点にコマンドを1つずつ追加し、経路の集約を後から有効にする

**※ 用語**: 経路集約 = 続いた範囲の経路を、短い1行にまとめて伝えること / NHRP = 相手の拠点の、本当のIPを聞く仕組み

## スライド6: 設定例: フェーズ3のハブとスポーク (FVRF、IKEv2)

**要旨**: 外側をVRF INETに分離し、内側はEIGRPまたはBGPで経路交換する

**ハブ**

```text
! ハブ
interface Tunnel0
 bandwidth 1000000
 ip address 172.16.0.1 255.255.255.0
 no ip redirects
 ip mtu 1400
 ip tcp adjust-mss 1360
 ip nhrp network-id 100
 ip nhrp authentication <8文字以内>
 ip nhrp map multicast dynamic
 ip nhrp redirect
 ip nhrp holdtime 600
 tunnel source GigabitEthernet0/0/0
 tunnel mode gre multipoint
 tunnel key 100
 tunnel vrf INET
 tunnel protection ipsec profile IPP
```

**拠点**

```text
! 拠点
interface Tunnel0
 bandwidth 100000
 ip address 172.16.0.11 255.255.255.0
 no ip redirects
 ip mtu 1400
 ip tcp adjust-mss 1360
 ip nhrp network-id 100
 ip nhrp authentication <同じ値>
 ip nhrp nhs 172.16.0.1 nbma
   198.51.100.1 multicast
 ip nhrp shortcut
 ip nhrp holdtime 600
 tunnel source GigabitEthernet0/0/0
 tunnel mode gre multipoint
 tunnel key 100
 tunnel vrf INET
 tunnel protection ipsec profile IPP
```

> **設計**: nhs の1行に「内側IP・外側IP・マルチキャスト転送」がまとまる(IOS XEの新しい書式)。network-id は装置内の識別番号、tunnel key は両端の一致が必要

**※ 用語**: IKE = VPNの両側が、鍵と方式を相談する約束 / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド7: ルーティング方式の選択: EIGRP・BGP・OSPF

**要旨**: 拠点数と、将来の接続先(他社機器・クラウド)で決める

| 方式 | 適する規模 | 要点 | 注意 |
| --- | --- | --- | --- |
| EIGRP | 〜数百拠点 | ハブで no split-horizon、summary-address。拠点は stub | Cisco中心。AS番号とタイマーをそろえる |
| iBGP + RR | 数百〜千 | ハブがRR。dynamic neighborで拠点を自動受入 | Hold時間の調整、属性設計の知識 |
| eBGP | 同上 | 拠点に私設ASを割当 | AS番号の管理 |
| OSPF | 〜数十拠点 | point-to-multipointを使う | 全拠点が同じエリアになり、集約ができない |

```text
! ハブ: BGP動的隣接 (拠点追加で変更不要)
router bgp 65010
 bgp listen range 172.16.0.0/24 peer-group SPOKES
 bgp listen limit 250
 neighbor SPOKES peer-group
 neighbor SPOKES remote-as 65010
 neighbor SPOKES timers 20 60
 address-family ipv4
  neighbor SPOKES activate
  neighbor SPOKES route-reflector-client
  neighbor SPOKES next-hop-self all
  aggregate-address 10.0.0.0 255.0.0.0 summary-only
```

- **集約の広告**: 拠点へは 10.0.0.0/8 だけ、必要ならデフォルトも。拠点側の経路表は数行で済む
- **EIGRPのstub**: 拠点が中継点になるのを防ぎ、障害時の問い合わせも減らす
- **明細の扱い**: ハブは各拠点の明細を持つ。拠点間の近道はNHRPが作るため、拠点に明細は不要

**※ 用語**: iBGP = 同じASの中で話すBGP / eBGP = 違うASと話すBGP / NHRP = 相手の拠点の、本当のIPを聞く仕組み

## スライド8: デュアルハブ設計: 1つの網に2ハブか、2つの網に分けるか

**要旨**: 推奨はデュアルクラウド。経路の重みで主副が明確になり、切り分けも容易

【構成図】
- 箱: ハブ1 (東京)、ハブ2 (大阪)、Tu1 網 172.16.1.0/24、Tu2 網 172.16.2.0/24、拠点A、拠点B
- 線: ハブ1 (東京) — Tu1 網 172.16.1.0/24
- 線: ハブ2 (大阪) — Tu2 網 172.16.2.0/24
- 線: ハブ1 (東京) — ハブ2 (大阪) (DC間)
- 線: Tu1 網 172.16.1.0/24 — 拠点A (主)
- 線: Tu1 網 172.16.1.0/24 — 拠点B (主)
- 線: Tu2 網 172.16.2.0/24 — 拠点A (副)
- 線: Tu2 網 172.16.2.0/24 — 拠点B (副)

| 観点 | シングルクラウド | デュアルクラウド |
| --- | --- | --- |
| トンネルIF | 拠点に1つ、NHSを2つ | 拠点に2つ |
| 主副の制御 | 難しい | **IF単位で容易** |
| 回線の使い分け | 1回線 | Tu1=回線A、Tu2=回線B |
| 設定量 | 少ない | やや多い |
| 推奨 | 単一回線の小拠点 | **標準** |

- **重み付け**: BGPなら拠点側でTu1受信をLP200、Tu2を100。ハブ側はDC間の経路で対称にする
- **プロファイルの共有**: 同じ物理IFを送信元にする複数トンネルでは tunnel protection … shared が必要
- **NHRP**: network-idとtunnel keyは網ごとに別の値

- **同時故障**: ハブ1の装置断・回線断・DC断のそれぞれで、拠点がTu2に移ることを試験する
- **ハブ間**: DC間リンクがないと、ハブ1側の拠点とハブ2側の拠点が通信できなくなる

**※ 用語**: NHRP = 相手の拠点の、本当のIPを聞く仕組み

## スライド9: 拡張性: ハブの上限を決める要素

**要旨**: 「拠点数」より「隣接数×更新頻度」「暗号化性能」「複製」で頭打ちになる

| 要素 | 計算例 (200拠点) | 目安 |
| --- | --- | --- |
| 暗号スループット | 200拠点×平均5Mbps=1Gbps、ピーク2倍 | 装置の実効値の50〜60%以内 |
| ルーティング隣接 | 200隣接 × Tu2本で最大400 | 機種の推奨値。タイマーは緩めに |
| マルチキャスト複製 | 1Mbpsの配信×200=200Mbps | DMVPN上の配信は最小限に |
| 一斉再接続 | ハブ再起動後に200拠点が同時にIKE | IKEの同時処理数、CPU |
| 拠点側の直結数 | 同時に通信する拠点数 | 小型機では上限を確認 |

- **分割の方法**: ハブを増やし拠点を割り振る、地域ハブを置く階層化(フェーズ3)
- **一斉再接続の緩和**: crypto call admission limit で同時交渉数を制限
- **拠点の暴走対策**: bgp maximum-prefix、NHRPの登録数上限

> **設計**: ハブの更新・再起動は「全拠点の再接続」を伴う。必ず片系ずつ、拠点がもう片方の網に移ったことを確認してから行う

**※ 用語**: スループット = 実際に運べる、1秒あたりの量 / NHRP = 相手の拠点の、本当のIPを聞く仕組み / IKE = VPNの両側が、鍵と方式を相談する約束

## スライド10: QoS・マルチキャスト・インターネット直結

**要旨**: 拠点ごとに回線速度が違うため、ハブの出口で「拠点別の整形」が必要

```text
! ハブ: 拠点別シェーピング
policy-map SITE-50M
 class class-default
  shape average 47500000
   service-policy WAN-QUEUE
interface Tunnel0
 nhrp map group SITE-50M
   service-policy output SITE-50M
!
! 拠点: 自分のグループ名を申告
interface Tunnel0
 nhrp group SITE-50M
!
! マルチキャスト
interface Tunnel0
 ip pim sparse-mode
 ip pim nbma-mode
```

- **拠点別の整形**: ハブ1Gから50Mの拠点へ一気に送ると、拠点の回線で破棄される。登録時に申告されたグループ名で自動的に適用
- **拠点間直結の通信**: ハブの整形を通らない。拠点どうしの下り輻輳は制御できない
- **PIM**: RPはハブ側に置く。nbma-modeで参加した拠点にだけ複製
- **インターネット直結**: FVRFのデフォルト経路は外側専用。端末の通信を直接出すには、内側VRFから外側VRFへNAT付きで経路を渡す。ゾーンベースFWで外からの通信を遮断
- **トンネル優先**: 社内宛はトンネル、その他は直接という「集約+デフォルト」の2行で表現できる

**※ 用語**: 輻輳 (ふくそう) = 混雑して、あふれそうな状態 / シェーパー = 超えた分をためて、ならして送る / PIM = ルータ同士が、番組を流す道を作る約束 / RP = 送る人と見る人の、待ち合わせ場所になるルータ / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド11: 切り分け: 4層を順番に確認する

**要旨**: 外側 → IPsec → NHRP → ルーティング。上の層だけ見ていると原因にたどり着けない

【流れ図】
1. **1 外側**: ping vrf INET <ハブの外側IP>
2. **2 IPsec**: show crypto ikev2 sa / ipsec sa
3. **3 NHRP**: show dmvpn detail、show ip nhrp (強調)
4. **4 経路**: show ip route、隣接状態
5. **5 近道**: show ip route nhrp、traceroute

| show dmvpn の状態 | 意味 | 調べる場所 |
| --- | --- | --- |
| UP | 正常 | — |
| IKE | IKEが未確立 | UDP500/4500、鍵、識別子 |
| IPSEC | IPsec SAが未確立 | transform、モード(transport) |
| NHRP | 登録できていない | NHSのアドレス、認証文字列、network-id、key |

| 症状 | 原因 |
| --- | --- |
| 拠点間が直接にならない | redirect/shortcutの漏れ、拠点間でUDP4500が遮断 |
| ハブ再起動後に戻らない | 古いSA。DPD、invalid-spi-recovery |
| 拠点のIP変更後に不通 | NHRPの保持時間切れ待ち。ip nhrp registration no-unique |
| 同じNAT配下の2拠点 | 別々の公開IPまたはポートが必要 |

```text
# show dmvpn detail        # show ip nhrp nhs detail        # show ip nhrp shortcut
# clear ip nhrp            # debug dmvpn condition peer nbma <外側IP>
```

**※ 用語**: SA = VPNの両側で合意した、鍵と方式の組 / IPS = 攻撃の型に合う通信を、見つけて止める機能 / NHRP = 相手の拠点の、本当のIPを聞く仕組み / IKE = VPNの両側が、鍵と方式を相談する約束

## スライド12: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 規模 | 拠点数、同時直結数、帯域 | 200拠点、1Gbps |
| フェーズ | 1/2/3 | フェーズ3 |
| 網の数 | ハブ、回線、クラウド | 2ハブ・2網 |
| ルーティング | 方式、集約 | iBGP+RR、10/8を広告 |
| 外側 | FVRF、固定IP | INET VRF、ハブ固定 |
| QoS | 拠点別の整形 | 回線速度でグループ化 |
| 識別 | key、network-id、鍵 | 網ごとに別。証明書推奨 |

**参考規格・資料**

- **RFC 2332**: NHRP
- **RFC 7018**: 自動発見型VPNの課題と要件
- **Cisco**: Dynamic Multipoint VPN設定ガイド
- **Cisco**: DMVPN設計ガイド(Phase 3 / IWAN)
- **Cisco**: FlexVPN(IKEv2ベースの代替)

**※ 用語**: NHRP = 相手の拠点の、本当のIPを聞く仕組み / iBGP = 同じASの中で話すBGP / IKE = VPNの両側が、鍵と方式を相談する約束 / VRF = 1台の中で、経路表を部屋ごとに分けること
