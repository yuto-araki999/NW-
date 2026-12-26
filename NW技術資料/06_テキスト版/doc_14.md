# 資料14 STP　スパニングツリー

ループの仕組み・選出・RSTP・MST・ルート設計・保護機能・障害対応

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 11枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: STPは「使わない」ではなく「出番が来ないように設計し、保険として残す」

- **L2にTTLはない**: ループすると数秒でVLAN全体と装置CPUが飽和する
- **ルートは自分で決める**: 既定のままだと古いスイッチがルートになり得る
- **Rapid PVST+かMST**: 従来のSTP(収束30〜50秒)は使わない
- **端末ポートはPortFast+BPDU Guard**: 変化の通知を減らし、誤接続を止める
- **HSRPとそろえる**: STPルートとゲートウェイActiveを同じ装置に
- **ブロックをなくす**: スタックやSVLとEtherChannelでループのない形にする

## スライド3: ループで何が起きるか: 増幅・MAC移動・重複受信

**要旨**: 物理冗長をそのままつなぐと、ブロードキャスト1つで停止に至る

【構成図】
- 箱: SW-A、SW-B、SW-C、PC
- 線: SW-A → SW-B (複製)
- 線: SW-B → SW-C (複製)
- 線: SW-C → SW-A (複製)
- 線: PC — SW-B

- **ブロードキャストストーム**: 同じフレームが両方向に回り続け、10Gリンクも瞬時に埋まる
- **MACアドレス表の不安定**: 同じMACが複数ポートで学習され、正常な通信も迷走する
- **フレームの重複**: 端末が同じデータを何度も受け取る
- **CPU高騰**: ARPやBPDUの処理で装置の管理接続も効かなくなる
- **波及範囲**: そのVLANを通す全スイッチ。トランクで延ばした分だけ広がる

| 兆候 | 確認 |
| --- | --- |
| 全ポートのLEDが一斉に激しく点滅 | 現地での最初の判断材料 |
| MACFLAP_NOTIF のログが連続 | どの2ポートの間で動いているかを追う |
| 入出力レートが同じ値で張り付き | show interfaces \| include rate |
| VLAN内だけ通信不能 | L3や他VLANは正常 |

(上の表の中の「\|」は、縦棒「|」1文字のこと。表の書式の都合で\が付いている)

## スライド4: ツリーの決まり方: 比較は常に「小さいほうが勝ち」

**要旨**: ルート → ルートポート → 指定ポート → 残りをブロック。順にブリッジID、コスト、送信側ID、ポートIDの順

【構成図】
- 箱: SW-A  ルート 優先度 4096、SW-B 8192、SW-C 32768
- 線: SW-A  ルート 優先度 4096 — SW-B 8192 (指定 → ルートP / cost 2,000)
- 線: SW-A  ルート 優先度 4096 — SW-C 32768 (指定 → ルートP / cost 2,000)
- 線: SW-B 8192 — SW-C 32768 (B=指定 / C=代替(ブロック))

【流れ図】
1. **1**: ブリッジIDが最小の装置がルート
2. **2**: ルートへの合計コスト最小のポートがルートポート
3. **3**: 区間ごとに指定ポートを1つ選ぶ
4. **4**: 残りは代替・バックアップとして止める

| 速度 | short方式(旧) | long方式 |
| --- | --- | --- |
| 1G | 4 | 20,000 |
| 10G | 2 | 2,000 |
| 25G | 1 | 800 |
| 40G | 1 | 500 |
| 100G | 1 | 200 |

- **ブリッジID**: 優先度(4096刻み)+VLAN番号+MAC。優先度が同じなら最小MAC=古い装置が勝ちやすい
- **コスト方式**: 10G以上が混在する網では spanning-tree pathcost method long に全台統一。混在するとツリーが想定外になる

## スライド5: 方式の比較: PVST+・Rapid PVST+・MST

**要旨**: Catalyst中心ならRapid PVST+、VLANが多い・他社混在ならMST

| 方式 | 規格 | 収束時間 | ツリー数 | 向く環境 | 注意 |
| --- | --- | --- | --- | --- | --- |
| STP | 802.1D | 30〜50秒 | 1 | 使わない | — |
| PVST+ | Cisco | 30〜50秒 | VLANごと | 使わない | — |
| Rapid PVST+ | 802.1w+Cisco | 数百ms〜数秒 | VLANごと | Cisco中心、VLAN 100以下 | VLAN数だけCPUとインスタンスを消費 |
| MST | 802.1s | 数百ms〜数秒 | インスタンスごと | VLAN多数、他社混在 | リージョン設定の完全一致が必要 |
| RSTP | 802.1w | 数百ms〜数秒 | 1 | 他社製の既定 | Cisco側はネイティブVLANで連携 |

- **RSTPが速い理由**: タイマー待ちではなく、隣同士の提案・同意(Proposal/Agreement)で即転送へ移る。全二重リンクが前提
- **代替ポート**: ルートポートが切れた瞬間に昇格する

- **機種の上限**: Rapid PVST+のインスタンス数は機種ごとに上限がある(例 128や300)。VLANを足す前に確認
- **混在**: 旧STPの装置が1台でもつながると、そのポートは旧方式の遅い収束に落ちる

## スライド6: ルートブリッジ設計: HSRPのActiveとそろえる

**要旨**: ずれていると、端末の通信が装置間リンクを余計に往復する

【構成図】
- 箱: DIST-1 STPルート / HSRP Active、DIST-2 予備ルート / Standby、ACC-1、ACC-2
- 線: DIST-1 STPルート / HSRP Active — DIST-2 予備ルート / Standby (トランク)
- 線: ACC-1 → DIST-1 STPルート / HSRP Active (転送)
- 線: ACC-1 — DIST-2 予備ルート / Standby (ブロック)
- 線: ACC-2 → DIST-1 STPルート / HSRP Active (転送)
- 線: ACC-2 — DIST-2 予備ルート / Standby (ブロック)

```text
! DIST-1
spanning-tree mode rapid-pvst
spanning-tree extend system-id
spanning-tree pathcost method long
spanning-tree vlan 1-4094 priority 4096
!
! DIST-2
spanning-tree vlan 1-4094 priority 8192
!
! アクセスSW (ルートにしない)
spanning-tree vlan 1-4094 priority 61440
```

- **VLAN別の負荷分散**: 奇数VLANはDIST-1、偶数VLANはDIST-2をルートにする方法もある。HSRPも同じ組にする。障害解析は複雑になる
- **装置間リンク**: DIST間はEtherChannelにし、片側のアクセスリンク断でも経路が残るようにする

- **macroを避ける**: root primary は実行時に値を計算するだけ。後から来た装置に負け得るため、数値で固定する
- **アクセスの優先度**: 61440にして、誤設定でもルートを奪わない

## スライド7: 保護機能: どのポートに何を入れるかを固定する

**要旨**: 誤接続・単方向リンク・ルート奪取という、STP自身では防げない事故を補う

| 機能 | 入れる場所 | 動作 | 入れない場合の事故 |
| --- | --- | --- | --- |
| PortFast | 端末・サーバ・AP | 即座に転送開始。変化通知も出さない | 起動時にDHCP失敗、TCN多発 |
| BPDU Guard | PortFastポート全て | BPDU受信でerr-disable | 持ち込みスイッチでループ |
| Root Guard | DISTからACC向きポート | 優位なBPDUを受けると一時停止 | 下位機器にルートを奪われる |
| Loop Guard | ルート・代替ポート | BPDU途絶時に転送へ移らない | 光の片芯断でループ |
| UDLD | 光リンク | 単方向を検出して停止 | 同上。L1に近い層で検知 |
| BPDU Filter | 原則使わない | BPDUを送受しない | **ループを検知できない** |

```text
! 全体設定
spanning-tree portfast default
spanning-tree portfast bpduguard
  default
spanning-tree loopguard default
udld aggressive
!
! DISTのACC向き
interface Po11
 spanning-tree guard root
```

> **設計**: Root GuardとLoop Guardは同じポートで併用できない。トランク接続のサーバやAPには spanning-tree portfast trunk を使う(スイッチ間のトランクには入れない)

## スライド8: ブロックポートをなくす構成: 物理は冗長、論理は1本

**要旨**: STPは有効のまま、ツリー上のループを作らない

**従来型: 帯域の半分が待機**

【構成図】
- 箱: DIST-1、DIST-2、ACC、ACC
- 線: DIST-1 — DIST-2
- 線: ACC — DIST-1
- 線: ACC — DIST-2 (ブロック)
- 線: ACC — DIST-2
- 線: ACC — DIST-1 (ブロック)

**MEC型: 全リンク利用**

【構成図】
- 箱: SVL/スタック (論理1台)、ACC、ACC
- 線: ACC — SVL/スタック (論理1台) (LACP 2本)
- 線: ACC — SVL/スタック (論理1台) (LACP 2本)

**L3アクセス型: L2区間なし**

【構成図】
- 箱: DIST-1、DIST-2、ACC(L3)、ACC(L3)
- 線: DIST-1 — DIST-2
- 線: ACC(L3) — DIST-1 (ECMP)
- 線: ACC(L3) — DIST-2
- 線: ACC(L3) — DIST-2
- 線: ACC(L3) — DIST-1

| 型 | 長所 | 短所 | 選ぶ条件 |
| --- | --- | --- | --- |
| 従来型 | 機種を選ばない | 帯域半分、STPに依存 | 既存延命、小規模 |
| MEC型 | 帯域2倍、切替1秒未満 | 論理1台のため更新時の影響範囲が大きい | Catalyst 9000のDIST更新 |
| L3アクセス型 | 障害範囲が最小、収束が速い | VLANを複数SWで共有できない | VLANをSW内に閉じられる |

## スライド9: トポロジ変更通知(TCN): 静かな障害の原因になる

**要旨**: 端末ポートが上下するたびにMAC表が短時間で消え、フラッディングが増える

【流れ図】
1. **端末がリンクダウン**: PortFastなしのポート
2. **TCNが発生**: ルートへ通知
3. **MAC表を破棄**: 全スイッチが該当VLANの学習を消去 (強調)
4. **フラッディング**: 再学習までVLAN全体に流れる
5. **体感**: 断続的な遅延、CPU上昇

```text
# show spanning-tree vlan 120 detail
!  Number of topology changes 1523
!  last change occurred 00:00:12 ago
!  from GigabitEthernet1/0/37
!
# show spanning-tree summary
# show spanning-tree inconsistentports
# show spanning-tree root
```

- **発生源の追跡**: 「from」のポートの先へ1台ずつ進む。最後は端末ポートに行き着くことが多い
- **対策**: 端末ポートにPortFastを徹底。省電力でリンクが切れるPCやAPの更新時に急増する
- **基準値**: 平常時の変化回数を週次で記録し、急増をしきい値にする
- **MSTでは**: VLANとインスタンスの対応変更は全台で同時に行う。不一致だと別リージョン扱いになる

## スライド10: ループ障害の対応手順: まず止血し、その後に原因を探す

**要旨**: 管理接続が切れる前提で、コンソールか管理網からの手順を用意しておく

【流れ図】
1. **1 範囲確認**: どのVLAN・どの階か。他VLANは正常か
2. **2 発生源の推定**: MACFLAPログ、入力レートが高いポート
3. **3 止血**: 冗長リンクの片方を停止。不明なら半分ずつ切り離す (強調)
4. **4 復旧確認**: CPU、レート、疎通が戻るか
5. **5 原因特定**: 直前の作業、持ち込み機器、配線
6. **6 再発防止**: BPDU Guard、ストーム制御、手順見直し

| よくある原因 | 見分け方 | 予防 |
| --- | --- | --- |
| 机上のハブ両端を壁に接続 | 端末ポートからMACFLAP | BPDU Guard+ストーム制御 |
| EtherChannelの片側だけ設定 | メンバーポート間でMACFLAP | LACP activeを使い静的onを避ける |
| 光の片芯断 | 片側だけリンクUP、BPDU途絶 | UDLD、Loop Guard |
| BPDUを通さない機器(安価なハブ、L2装置) | STPが正常なのにループ | ストーム制御、keepaliveによる検知 |

## スライド11: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 方式 | 全台で統一 | Rapid PVST+ / long方式 |
| ルート | 主・予備を数値で固定 | 4096 / 8192 / 他61440 |
| HSRPとの一致 | VLANごとのActive | DIST-1に統一 |
| 保護機能 | ポート種別ごとの適用表 | 端末=PortFast+BPDU Guard |
| ブロック位置 | 図に明記 | ACC-2側Po2 |
| 収束試験 | リンク断・装置断・復帰 | 1秒以内、pingの欠落数 |
| 監視 | TCN回数、err-disable | 週次で差分確認 |

**参考規格・資料**

- **IEEE 802.1Q-2022**: RSTP・MSTを統合済み
- **Cisco**: Spanning Tree Protocol設計・保護機能ガイド
- **Cisco**: Catalyst 9000 Layer 2設定ガイド(インスタンス上限は版数で確認)
