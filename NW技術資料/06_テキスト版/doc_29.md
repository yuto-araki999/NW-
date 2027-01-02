# 資料29 CEF　Cisco Express Forwarding

FIBと隣接表・転送の3方式・負荷分散・TCAM/SDM・パント・切り分け

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 11枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: 経路表は「候補」、実際に転送しているのはFIBと隣接表。障害時は必ずCEFまで見る

- **2つの表で転送**: FIB=宛先ごとの次ホップ、隣接表=次ホップのL2ヘッダ
- **CPUを使わない**: 先に計算済みのためハードウェアで転送できる
- **パントに注意**: 例外パケットはCPUへ回り、性能低下とCPU高騰を招く
- **分散はフロー単位**: 宛先・送信元のハッシュで経路を固定する
- **表には上限がある**: TCAMの配分(SDMテンプレート)が拡張性を決める
- **確認は exact-route**: どの経路を通るかを1つの通信単位で確認できる

**※ 用語**: TCAM = ACLや経路を高速に調べる、機器の中の専用メモリ。容量に限りがある

## スライド3: 転送方式の変遷: 都度検索から事前計算へ

**要旨**: CEFは「経路が変わったときだけ計算」。最初の1パケットから高速に転送できる

| 方式 | 動作 | 最初のパケット | 弱点 |
| --- | --- | --- | --- |
| プロセススイッチング | 全パケットをCPUが経路検索 | CPU | 低速。ip cache無効時やデバッグ時に発生 |
| ファストスイッチング | 初回だけCPU、結果をキャッシュ | CPU | 宛先が増えるとキャッシュが揺れる。現行では使わない |
| **CEF** | 経路表から事前に表を作りハードへ配布 | 高速転送 | 表の容量。例外パケットはCPUへ |

【構成図】
- 箱: OSPF / BGP 静的、RIB (経路表)、FIB、ARP / NDP、隣接表、ASIC / TCAM ラインカード
- 線: OSPF / BGP 静的 → RIB (経路表)
- 線: RIB (経路表) → FIB (事前計算)
- 線: ARP / NDP → 隣接表 (MACアドレス)
- 線: FIB → ASIC / TCAM ラインカード
- 線: 隣接表 → ASIC / TCAM ラインカード
- 線: FIB — 隣接表 (参照)

> **設計**: CEFはIOS XEで既定で有効。無効化は多くの機種で不可能または非推奨。「経路表は正しいのに通らない」場合は、RIBからFIB、FIBからハードウェアへの反映を順に確認する

**※ 用語**: NDP = IPv6での、ARPの代わりの仕組み / TCAM = ACLや経路を高速に調べる、機器の中の専用メモリ。容量に限りがある

## スライド4: FIBと隣接表の中身を読む

**要旨**: FIBは再帰検索を済ませた最終形。BGPの次ホップも物理IFまで解決されている

**表示例(要約)**

```text
# show ip cef 10.2.5.10 detail
10.2.0.0/16, epoch 3, flags [rib only nolabel]
  recursive via 10.255.0.2
    nexthop 10.255.1.1 TenGig1/1/1
!
# show adjacency TenGig1/1/1 detail
IP  10.255.1.1(12)
    0 packets, 0 bytes
    epoch 0
    Encap length 14
    AABBCC000100AABBCC0002000800
    L2 destination address byte offset 0
    ARP
```

| 隣接の種類 | 意味 | 起きること |
| --- | --- | --- |
| cached / valid | MAC解決済み | 高速転送 |
| glean | 直結だがMAC未学習 | CPUがARPを出す |
| incomplete | ARPに応答がない | 破棄。相手停止やVLAN不一致 |
| receive | 自装置宛 | CPUで処理 |
| null | Null0宛 | 破棄 |
| drop / discard | 不正・拒否 | 破棄 |
| punt | ハードで処理不可 | CPUへ回す |

- **Encapの読み方**: AABBCC000100=宛先MAC、AABBCC000200=送信元MAC、0800=IPv4。ここが想定と違えば古いARPや重複IPを疑う
- **gleanの攻撃**: 存在しないアドレスへのスキャンでARPが大量発生しCPUが上がる。CoPPの glean クラスで制限される

**※ 用語**: Null0 = 入れた物を捨てる、仮想のIF。機器の中のごみ箱 / 再帰的な経路 = 次の渡し先を、もう一度経路表で調べ直すこと / CoPP = 機器自身のCPUに届く通信の量を、制限する機能

## スライド5: 負荷分散: フロー単位のハッシュと極性化

**要旨**: 同じ通信は同じ経路に固定される。順序は守られるが、均等になるとは限らない

**極性化: 2段目でも同じ計算をして片寄る**

【構成図】
- 箱: L3-A、L3-B、L3-C、D、E、F、G
- 線: L3-A → L3-B (偶数ハッシュ)
- 線: L3-A → L3-C (奇数ハッシュ)
- 線: L3-B → D
- 線: L3-B — E (未使用)
- 線: L3-C — F (未使用)
- 線: L3-C → G

| アルゴリズム | ハッシュ材料 | 使い分け |
| --- | --- | --- |
| universal (既定) | 送信元・宛先IP+**装置固有ID** | 極性化を防ぐ標準 |
| include-ports | 上記+L4ポート | 少数の端末間で多数の通信がある場合 |
| original | 送信元・宛先IPのみ | 極性化しやすい。使わない |
| per-packet | 1パケットごと | 順序が乱れる。使わない |

```text
ip cef load-sharing algorithm include-ports source destination
!
# show ip cef exact-route 10.1.1.10 10.2.5.10
# show ip cef exact-route 10.1.1.10 src-port 50001
     10.2.5.10 dest-port 443
```

- **偏りの確認**: 各リンクの利用率を5分単位で比べ、差が2倍を超えるならハッシュ材料を見直す
- **不等コスト**: EIGRPのvariance以外では重み付けは限定的。帯域の異なるリンクは等コストにしない

**※ 用語**: ECMP = 同じ遠さの道が2本以上あり、分けて使うこと

## スライド6: ハードウェアの表とSDMテンプレート: 用途に合わせて配分する

**要旨**: CatalystのASICは表の合計が決まっている。経路・MAC・ACLの配分を選ぶ

| 表 | 何を入れるか | 枯渇時の症状 |
| --- | --- | --- |
| MAC | 学習したMAC | フラッディング増加 |
| ホスト経路 | 直結端末(ARP分)の/32 | 一部の端末だけ通信不可・低速 |
| LPM経路 | OSPF/BGPの経路 | 新しい経路が入らずCPU処理 |
| マルチキャスト | グループの出力先 | 映像が止まる |
| ACL / QoS TCAM | フィルタ、分類 | ACL適用失敗。機種により破棄 |
| NetFlow | フロー情報 | 統計の欠落 |

```text
# show sdm prefer
# show platform hardware fed switch active
     fwd-asic resource tcam utilization
!
! 変更は再起動が必要
sdm prefer distribution
!  (機種により core, nat,
!   custom などを選択)
```

- **見積もり**: 端末数(IPv4+IPv6)、VLAN数、経路数、ACE数を足し上げ、データシートの上限の70%以内に収める
- **IPv6の倍率**: IPv6はIPv4の2倍以上を消費する表がある

- **ACLの展開**: 範囲指定(range)やオブジェクトグループは内部で複数行に展開される
- **監視**: TCAM使用率をSNMPかテレメトリで取得し、80%で警告

> **要確認**: コマンド書式と上限値は機種(UADP 2.0/3.0、Silicon One)と版数で異なる。採用機種のデータシートと show sdm prefer の実表示で確認する

**※ 用語**: フラッディング = 行き先の口が分からず、同じVLANの全部の口へ流すこと / ACE = ACLの中の1行 / テレメトリ = 機器の側から、状態を送り続ける監視 / オブジェクトグループ = IPやポートに名前を付けて、まとめて扱う書き方 / NetFlow = だれがどれだけ通信したかの、記録 / TCAM = ACLや経路を高速に調べる、機器の中の専用メモリ。容量に限りがある

## スライド7: パント: ハードウェアで処理できない通信はCPUへ回る

**要旨**: CPU高騰の多くは「転送」ではなく「例外」。原因の種類を知れば減らせる

| CPUに回る通信 | 理由 | 対策 |
| --- | --- | --- |
| 自装置宛 (SSH、SNMP、OSPF) | 制御に必要 | CoPPで量を制限 |
| TTL=1、TTL切れ | ICMP返信が必要 | ループの解消、CoPP |
| 未解決の宛先 (glean) | ARP生成 | スキャン元の遮断、Null0集約 |
| ICMPリダイレクト | 同じIFから出る経路 | no ip redirects、経路見直し |
| ACLのlog付き行 | ログ生成 | logを外す、件数制限 |
| IPオプション、分割が必要なパケット | ハード非対応 | ip options drop、MTU調整 |
| TCAMあふれ | 表に入らない | 集約、SDM変更 |
| DHCP Snooping、ARP検査の対象 | 中身の確認 | レート制限 |

```text
# show processes cpu sorted
     | exclude 0.00
# show platform hardware fed
     switch active qos queue
     stats internal cpu policer
!
! CPUに届くパケットを採取
# monitor capture CPU
     control-plane both
# monitor capture CPU match any
# monitor capture CPU start
# show monitor capture CPU
     buffer brief
```

> **設計**: ICMPリダイレクトは、クライアントと次ホップが同じVLANにいる構成(FWとL3SWが同居など)で大量発生する。no ip redirects を全SVIの標準設定に入れる

**※ 用語**: スヌーピング = スイッチが通信をのぞいて、必要な口を覚えること / MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト / TTL = ルータを通るたびに1減る数。0で捨てられる / SVI = VLANに付ける仮想のIF。interface Vlan10 のこと / Null0 = 入れた物を捨てる、仮想のIF。機器の中のごみ箱 / CoPP = 機器自身のCPUに届く通信の量を、制限する機能 / TCAM = ACLや経路を高速に調べる、機器の中の専用メモリ。容量に限りがある

## スライド8: 収束とCEF: 予備経路を先に書き込んでおく

**要旨**: 経路数が多いほどFIBの書き換えに時間がかかる。階層化と事前登録で短縮する

| 方式 | 内容 | 効果 |
| --- | --- | --- |
| 階層FIB (PIC Core) | BGP経路を「次ホップへの参照」で持つ | 次ホップ1つの書き換えで全経路が切替 |
| BGP PIC Edge | 予備の次ホップをFIBに登録 | 出口断でも計算なしで切替 |
| OSPF LFA / rLFA | 迂回先を事前計算 | 隣接断で50ms級 |
| EtherChannel | 束の中で再分散 | 経路計算が起きない |

**階層FIBの考え方**

【構成図】
- 箱: 経路A、経路B、経路C…N、共有の 次ホップ、主 IF、予備 IF
- 線: 経路A — 共有の 次ホップ
- 線: 経路B — 共有の 次ホップ
- 線: 経路C…N — 共有の 次ホップ
- 線: 共有の 次ホップ → 主 IF
- 線: 共有の 次ホップ → 予備 IF (事前登録)

- **平坦なFIB**: 10万経路が同じ次ホップを使っていれば10万行を書き換える。階層化なら1か所
- **確認**: show ip cef <宛先> detail に repair / backup path が表示されるか
- **適用条件**: 機種・ライセンス・版数の対応を確認。予備経路がBGPで受信されていることが前提(additional-pathsやRR設計が必要)

**※ 用語**: 収束 = 故障の後、全部の機器の経路がそろうまでの動き / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド9: CEFとuRPF・PBR・NetFlow: FIBを利用する機能の関係

**要旨**: 同じ転送経路上で処理されるため、組み合わせと順番を理解しておく

**入力から出力までの概念的な順序**

【流れ図】
1. **入力ACL**: 受信IFのフィルタ
2. **uRPF**: 送信元が正しいIFから来たか
3. **入力QoS**: 分類・マーキング
4. **PBR**: 条件に合えばFIBより優先 (強調)
5. **FIB検索**: 宛先で次ホップ決定
6. **出力ACL**: 送信IFのフィルタ
7. **出力QoS**: キュー・シェーピング

| uRPFモード | 判定 | 使う場所 |
| --- | --- | --- |
| strict (rx) | 送信元への最適経路が受信IFと一致 | 端末VLAN、単一出口の拠点 |
| loose (any) | 送信元への経路があればよい | 複数回線・非対称がある境界 |
| VRF | VRF内の経路で判定 | 事業者接続 |

```text
interface Vlan120
 ip verify unicast source reachable-via rx
!
# show ip interface Vlan120 | include verify
# show ip traffic | include RPF
```

> **補足**: 機能の細かな処理順は機種・版数で異なる。NATやIPsecが加わる場合は、該当機種のパケット処理順の資料で確認する

**※ 用語**: シェーパー = 超えた分をためて、ならして送る / RPF = 送信元へ戻る道から来たかを確かめ、違えば捨てる検査 / 非対称経路 = 行きと帰りで、違う道を通ること / PBR = 宛先ではなく、送信元などの条件で道を決めること / VRF = 1台の中で、経路表を部屋ごとに分けること / NetFlow = だれがどれだけ通信したかの、記録

## スライド10: 切り分け: RIB → FIB → 隣接 → ハードウェアの順に照合

**要旨**: 「経路はあるのに通らない」を、どの段階で食い違ったかで特定する

【流れ図】
1. **1 RIB**: show ip route <宛先>
2. **2 FIB**: show ip cef <宛先>
3. **3 実経路**: show ip cef exact-route
4. **4 隣接**: show adjacency <IF> detail
5. **5 L2**: show mac address-table
6. **6 ハード**: show platform … forward / fed

| 食い違い | 考えられる原因 | 対処 |
| --- | --- | --- |
| RIBあり・FIBなし | CEF無効、メモリ不足、書込み遅延 | ログ確認、clear ip route <経路> |
| FIBあり・隣接 incomplete | ARP応答なし、VLAN/STP | 相手機器とL2の確認 |
| 隣接のMACが違う | 重複IP、古いARP | clear arp、重複の調査 |
| ソフトは正常・通らない | ハードへの反映不良、TCAMあふれ | 使用率確認、保守窓口へ情報採取 |
| 特定の通信だけ失敗 | ECMPの1本だけ異常 | exact-routeで経路を特定し、その区間を迂回 |
| 遅い・CPU高い | パント | CPU宛キャプチャ |

**※ 用語**: TCAM = ACLや経路を高速に調べる、機器の中の専用メモリ。容量に限りがある / ECMP = 同じ遠さの道が2本以上あり、分けて使うこと

## スライド11: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 表の容量 | MAC・経路・ACLの見積 | 上限の70%以内 |
| SDM | テンプレート | DIST=distribution等 |
| ハッシュ | 全台の方式 | include-ports / universal |
| 不要なCPU処理 | redirects、unreachables、log | 標準設定で抑制 |
| uRPF | 端末VLANはstrict | 境界はloose |
| 監視 | CPU、TCAM、パント数 | 80%で警告 |
| 高速切替 | PIC / LFAの要否 | 1秒以内要件なら検討 |

**参考規格・資料**

- **Cisco**: IP Switching: CEF設定ガイド
- **Cisco**: Catalyst 9000 System Management(SDM)
- **RFC 3704**: uRPF / 送信元検証(BCP 84)
- **RFC 7490**: Remote LFA

**※ 用語**: TCAM = ACLや経路を高速に調べる、機器の中の専用メモリ。容量に限りがある
