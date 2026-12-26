# 資料58 仮想ネットワーク　オーバーレイ

VXLAN・EVPN・スパインリーフ・エニーキャストGW・設計値・SD-Access/ACI比較・切り分け

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 13枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: 物理はL3で単純に、サービスは仮想網で柔軟に。VXLAN+EVPNが現在の標準

- **2層に分ける**: アンダーレイ=IP到達性だけ、オーバーレイ=利用者の網
- **VXLANはL2をUDPで運ぶ**: 24ビットの番号で約1,600万の網
- **EVPNが地図を配る**: MACとIPの場所をBGPで通知し、フラッディングを減らす
- **GWは全リーフに**: 同じIP・MACを持ち、端末が動いても変わらない
- **MTUを増やす**: アンダーレイは9216を標準に
- **障害は2段で見る**: 下位網の到達性を確認してから上位を見る

## スライド3: なぜオーバーレイか: VLANとSTPの限界

**要旨**: 拡張・分離・移動の3つの要求を、物理構成を変えずに満たす

| 課題 | 従来 (VLAN+STP) | オーバーレイ (VXLAN EVPN) |
| --- | --- | --- |
| 網の数 | 4,094まで | 約1,677万 |
| 冗長リンク | STPで片方が待機 | **ECMPで全部使う** |
| L2の範囲 | トランクを延ばす | L3網の上に必要な所だけ |
| 障害の波及 | ループが全体へ | リーフ単位に限定 |
| 中継機器のMAC表 | 全端末を学習 | スパインは学習しない |
| ゲートウェイ | 特定の2台に集中 | 全リーフで分散 |
| 必要な知識 | L2中心 | BGP、VXLAN。設定量は多い |

【構成図】
- 箱: 仮想網A、仮想網B、仮想網C、アンダーレイ: L3 (OSPF/BGP)、スパイン・リーフ・光配線
- 線: 仮想網A — アンダーレイ: L3 (OSPF/BGP)
- 線: 仮想網B — アンダーレイ: L3 (OSPF/BGP)
- 線: 仮想網C — アンダーレイ: L3 (OSPF/BGP)
- 線: アンダーレイ: L3 (OSPF/BGP) — スパイン・リーフ・光配線

> **設計**: VLANが数十、スイッチが10台程度で、サーバの移動範囲が限られるなら、従来構成+StackWise Virtual/vPCで十分。「使いたい機能」ではなく「解きたい課題」で判断する

## スライド4: VXLANのパケットと用語

**要旨**: 元のEthernetフレーム全体を、UDP/IPで包んで相手のリーフまで運ぶ

【パケットの図: 左から順】
- VXLAN: [外側Eth 14B] [外側IP 20B VTEP間] [UDP 8B 宛先4789] [VXLAN 8B VNI 24bit] [内側Eth 14B] [内側IP] [データ]

| 用語 | 意味 |
| --- | --- |
| VTEP | 包む・ほどく装置。リーフのLoopback |
| VNI | 仮想網の番号。VLANの代わり |
| L2VNI | 同じサブネットの延伸用 |
| L3VNI | VRFごとに1つ。サブネット間の転送用 |
| NVE | VTEPのインターフェース(設定名) |
| BUM | 宛先不明・ブロードキャスト・マルチキャスト |

- **追加サイズ**: 50B(内側に802.1Qがあれば54B、IPv6なら70B)。アンダーレイは最低1550、実務は9216
- **UDP送信元ポート**: 内側の5つ組のハッシュで決まる。スパインは外側だけ見てECMPできる
- **暗号化なし**: DC間ではMACsec、IPsec、CloudSec等を併用
- **QoS**: 内側のDSCPを外側へ写す設定を確認
- **Geneve**: 拡張可能な後継形式(UDP6081)。仮想化製品やクラウドで利用

## スライド5: EVPN: MACとIPの場所をBGPで配る

**要旨**: VXLAN単体では「流して覚える」しかない。EVPNが制御面を担う

【やり取りの図: 登場者 = 端末A (リーフ1)、リーフ1、スパイン (RR)、リーフ2】
1. 端末A (リーフ1) → リーフ1: 通信開始。MAC/IPを学習
2. リーフ1 → スパイン (RR): Type2: MAC-A, IP-A, VNI, 次ホップ=リーフ1
3. スパイン (RR) → リーフ2: 反射
4. (リーフ2の中) MAC-A/IP-Aを表に登録
5. リーフ1 → リーフ2: 以後のデータはVXLANで直接

| 種別 | 内容 | 用途 |
| --- | --- | --- |
| Type 1 | 複数接続の情報 | ESIマルチホーム |
| **Type 2** | MACとIP | 端末の場所 |
| **Type 3** | BUMの配送先 | 複製の宛先 |
| Type 4 | 代表の選出 | ESIマルチホーム |
| **Type 5** | IPの経路 | 外部経路、集約 |

- **ARP抑制**: リーフがIPとMACの対応を知っているので、ARPに代理で答える。ブロードキャストが大きく減る
- **移動の検出**: MAC移動の回数(シーケンス番号)が大きい方を正とする。短時間に何度も移動すれば重複とみなして停止
- **BUMの配送**: ①アンダーレイのマルチキャスト ②入口での複製(ingress replication)。小〜中規模は②が簡単、リーフが多い・BUMが多いなら①
- **RD/RT**: MPLS L3VPNと同じ考え。autoで自動生成すると設定が減る(他AS間では手動)

## スライド6: スパインリーフの物理設計: 段数と収容比を決める

**要旨**: 全リーフから全スパインへ接続。リーフどうし・スパインどうしは原則つながない

【構成図】
- 箱: Spine1、Spine2、Leaf1、Leaf2、Leaf3、Leaf4、Border、サーバ、サーバ、WAN/FW
- 線: Spine1 — Leaf1
- 線: Spine1 — Leaf2
- 線: Spine1 — Leaf3
- 線: Spine1 — Leaf4
- 線: Spine1 — Border
- 線: Spine2 — Leaf1
- 線: Spine2 — Leaf2
- 線: Spine2 — Leaf3
- 線: Spine2 — Leaf4
- 線: Spine2 — Border
- 線: サーバ — Leaf1
- 線: サーバ — Leaf2
- 線: サーバ — Leaf3
- 線: サーバ — Leaf4
- 線: Border — WAN/FW

| 計算 (リーフ1台) | 値 |
| --- | --- |
| 下り: 25G×48 | 1,200G |
| 上り: 100G×6 | 600G |
| 収容比 | 2:1 |
| スパイン1台故障時 | 4:1に悪化(2台構成) |
| 収容サーバ数 | 2台1組で48台×組数 |

- **スパインの台数**: 2台なら1台故障で帯域半減、4台なら25%減。止めずに更新したいなら4台が楽
- **拡張**: 帯域不足ならスパインを追加、ポート不足ならリーフを追加
- **上限**: スパインのポート数=リーフの最大数。超えるなら3段(スーパースパイン)

- **サーバの接続**: 2台のリーフへ。vPC/SVLで組にするか、ESIマルチホーム
- **ボーダー**: WAN・FW・LBの接続は専用リーフに集約し、一般リーフと分ける
- **AI/ストレージ用**: 1:1(遮断なし)とロスレス設定(PFC/ECN)を別の網で検討

## スライド7: アンダーレイ設計: LoopbackとMTUが届けばよい

**要旨**: 単純さが最優先。余計な経路を載せない

| 項目 | 設計 | 理由 |
| --- | --- | --- |
| IGP | OSPF(全部Area 0、p2p) または eBGP | 小〜中規模はOSPF、大規模はeBGP |
| 機器間リンク | /31 または unnumbered | アドレス節約、設定の自動化 |
| Loopback0 | ルータID、BGP用 /32 | 隣接の安定 |
| Loopback1 | VTEP用 /32。2台1組なら共有アドレスも | 役割を分けると切替の影響が小さい |
| MTU | 9216 (全リンク) | 内側9000+50以上 |
| ECMP | スパイン数以上 | 全経路を使用 |
| 検知 | BFDは必要な区間だけ | 直結の光は断検知で足りる |
| マルチキャスト | 使うならPIM-SM+Anycast RP(スパイン) | BUM配送用 |

```text
interface Loopback1
 ip address 10.254.1.11
   255.255.255.255
 ip ospf 1 area 0
!
interface HundredGigE1/0/49
 no switchport
 mtu 9216
 ip unnumbered Loopback0
 ip ospf network point-to-point
 ip ospf 1 area 0
!
# ping 10.254.1.12 source Lo1
   size 9100 df-bit
```

## スライド8: オーバーレイの設定例 (Catalyst 9000 / IOS XE)

**要旨**: VLANとVNIの対応、SVIのエニーキャスト化、L3VNI、BGP EVPNの4つを組む

```text
l2vpn evpn
 router-id Loopback1
l2vpn evpn instance 10 vlan-based
 encapsulation vxlan
vlan configuration 10
 member evpn-instance 10 vni 10010
vlan configuration 900
 member vni 50900
vrf definition CORP
 rd 10.254.0.11:900
 address-family ipv4
  route-target both 65010:900
  route-target both 65010:900 stitching
interface Vlan10
 vrf forwarding CORP
 ip address 10.10.0.1 255.255.255.0
 mac-address 0000.0a0a.0001
interface Vlan900
 vrf forwarding CORP
 ip unnumbered Loopback1
 no autostate
```

```text
interface nve1
 no ip address
 source-interface Loopback1
 host-reachability protocol bgp
 member vni 10010 ingress-replication
 member vni 50900 vrf CORP
!
router bgp 65010
 neighbor 10.254.0.1 remote-as 65010
 neighbor 10.254.0.1 update-source Lo0
 address-family l2vpn evpn
  neighbor 10.254.0.1 activate
  neighbor 10.254.0.1
    send-community both
 address-family ipv4 vrf CORP
  advertise l2vpn evpn
  redistribute connected
```

> **要確認**: 構文はNX-OSとIOS XEで大きく異なり、IOS XEでも版数で差がある。上は構造を理解するための例。採用機種・版数の設定ガイドで確認する

## スライド9: 分散エニーキャストGWとサブネット間の転送

**要旨**: 端末は常に直近のリーフをGWとして使う。サブネット間はL3VNIで1回だけ運ぶ

【構成図】
- 箱: 端末A 10.10.0.5、リーフ1 GW .1、スパイン、リーフ2 GW .1、端末B 10.20.0.7
- 線: 端末A 10.10.0.5 → リーフ1 GW .1 (① GWへ)
- 線: リーフ1 GW .1 → スパイン
- 線: スパイン → リーフ2 GW .1 (② L3VNI 50900)
- 線: リーフ2 GW .1 → 端末B 10.20.0.7 (③ 配送)

- **対称型IRB**: 入口リーフでルーティングしL3VNIで運び、出口リーフで再度ルーティング。各リーフは自分に関係するVLANだけ持てばよい
- **非対称型**: 入口でルーティングし、宛先のL2VNIで運ぶ。全リーフに全VLANが必要になる
- **同じMAC**: 全リーフで同じ仮想MAC。端末のARPが変わらない
- **外部との接続**: ボーダーリーフのVRFからFW・WANへeBGP。Type5で集約経路を配る

| 注意点 | 内容 |
| --- | --- |
| 装置からのping | GWのIPは全リーフ共通。応答が別のリーフに戻ることがある。確認用に固有のLoopbackをVRFに置く |
| DHCPリレー | giaddrが全リーフ同じだと応答の戻り先が決まらない。Option 82と固有の送信元を設定 |
| FWをGWにする | L2VNIだけ延ばし、GWをFWに置く構成も可能。全通信がFWに集まる |
| 片側だけの端末 | 2台1組のリーフの片方だけに接続した機器は、迂回路の帯域を消費 |

## スライド10: 実現方式の比較: 自作EVPN・ACI・SD-Access・NSX

**要旨**: 「誰が制御するか」と「どこから包むか」が違う

| 観点 | VXLAN EVPN(自作) | Cisco ACI | Cisco SD-Access | VMware NSX |
| --- | --- | --- | --- | --- |
| 主な場所 | DC、キャンパス | DC | キャンパス | 仮想化基盤 |
| 包む場所 | スイッチ | スイッチ | スイッチ | ホスト |
| 制御 | BGP EVPN | APIC(方針型) | LISP + Catalyst Center | NSX Manager |
| 分離の単位 | VRF、VNI | EPG、契約 | VN、SGT | セグメント、分散FW |
| 既存機器 | 混在しやすい(標準) | Nexus 9000で統一 | Catalyst 9000等で統一 | 物理は問わない |
| 運用 | CLI/自動化を自作 | GUI/API。学習が必要 | GUI中心、ISE連携 | サーバ側の担当 |
| 向く組織 | NWの技術力がある | 大規模DC、方針重視 | 利用者単位の制御 | VMware中心 |

> **設計**: どの製品を選んでも、下はIP網+VXLANでほぼ共通。この資料の内容を理解しておくと、製品固有の用語(EPG、VN等)を対応付けて学べる

## スライド11: DC間接続(DCI): 延ばす範囲を絞り、障害を分ける

**要旨**: 2つのDCを1つの大きなファブリックにしない。境界で一度終端する

| 方式 | 内容 | 障害の分離 | 向く場面 |
| --- | --- | --- | --- |
| 1つのファブリックを延伸 | 両DCを同じ制御で | 弱い | 同一敷地、近距離 |
| **マルチサイト EVPN** | 境界ゲートウェイで再生成 | 強い | DC間の標準 |
| L3のみ接続 | サブネットを分ける | 最も強い | アプリ側で冗長化できる |
| OTV / VPLS | L2だけ延ばす | 中 | 旧構成の継続、移行期 |

- **必要なVLANだけ**: 延伸は「移行中」「クラスタが必須」のものに限定し、台帳に期限を書く
- **BUMの制限**: DC間でブロードキャスト量の上限を設ける

- **外部への出口**: 両DCにGWと出口があると、行きと戻りが別DCになりFWで破棄される。端末のIP(/32)を広告する、または出口を片側に固定する
- **帯域と遅延**: 同期ストレージは往復5〜10ms以下が目安。VXLANの50Bを考慮したMTUを回線事業者に確認

## スライド12: 切り分け: アンダーレイ → 制御面 → 転送面の順

**要旨**: 「どちらの網の問題か」を最初に決めると、調査時間が大きく縮む

【流れ図】
1. **1 下位網**: VTEP間のping (大きいサイズ)
2. **2 NVE**: show nve peers、vni
3. **3 学習**: show mac address-table、ARP
4. **4 EVPN**: show bgp l2vpn evpn (強調)
5. **5 転送**: show l2route evpn mac ip
6. **6 GW**: VRFの経路、L3VNI

| 症状 | 原因 | 対処 |
| --- | --- | --- |
| 同じVLANで別リーフ間が不通 | VNIの対応違い、RT不一致 | VLAN-VNI表、RT |
| 小さい通信だけ通る | 下位網のMTU | 全リンク9216 |
| サブネット間だけ不通 | L3VNIの未設定、SVIがdown | nve vni、SVI状態 |
| 一部の端末だけ | MAC重複・移動の凍結 | 移動回数、重複検知のログ |
| 外部へ出られない | ボーダーのType5、FWの戻り | VRF経路、相手の/32 |
| ピアが出ない | 相手に同じVNIがない、BGPの拡張コミュニティ未送信 | Type3の受信、send-community |

## スライド13: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 目的 | 移動性、分離、拡張 | VM移動、テナント5 |
| 規模 | リーフ、スパイン、端末数 | 8リーフ、2スパイン、2,000台 |
| アンダーレイ | IGP、MTU、Loopback | OSPF、9216、2種類 |
| 番号 | VNI、L3VNI、RT | L2=10000+VLAN、L3=50000+ |
| GW | 分散 / FW | 分散、重要VRFはFW |
| BUM | 複製方式 | 入口複製 |
| 外部接続 | ボーダー、経路 | eBGP、集約のみ |

**参考規格・資料**

- **RFC 7348**: VXLAN
- **RFC 7432 / 8365**: EVPN / VXLANでの利用
- **RFC 9135 / 9136**: IRB / Type5経路
- **RFC 7938**: 大規模DCでのBGP
- **RFC 9014**: EVPNのDC間接続
- **Cisco**: Catalyst 9000 BGP EVPN VXLAN設定ガイド
