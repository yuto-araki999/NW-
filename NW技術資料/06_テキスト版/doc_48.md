# 資料48 MPLS

ラベル転送・LDP・L3VPN・L2VPN・TE・QoS・Segment Routing・設計

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 12枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: MPLSは「入口で一度だけ判断し、以後はラベルで運ぶ」。最大の用途は顧客ごとの分離(L3VPN)

- **ラベルは4バイト**: L2とL3の間に入る。中継機器はIPを見ない
- **入口で決める**: PEが経路とVPNを判断し、Pは運ぶだけ
- **L3VPNが主役**: VRF+RD/RT+MP-BGPで重複アドレスの顧客を収容
- **ラベルは2段**: 外側=出口PEまで、内側=どのVPNか
- **企業利用は2通り**: 事業者のIP-VPNを使う側か、自社網をMPLS化する側か
- **新規はSR**: LDPやRSVP-TEをSegment Routingに置き換える流れ

**※ 用語**: MPLS = 札を付けて運ぶ、主に事業者の網の方式 / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド3: ラベル転送の仕組み: 付ける・替える・外す

**要旨**: IP経路の検索は入口の1回だけ。中継はラベル表の参照で済む

【構成図】
- 箱: CE、PE1 入口、P1、P2、PE2 出口、CE
- 線: CE → PE1 入口 (IP)
- 線: PE1 入口 → P1 (24)
- 線: P1 → P2 (17)
- 線: P2 → PE2 出口 (外す)
- 線: PE2 出口 → CE (IP)

【パケットの図: 左から順】
- ラベルヘッダ (4B): [Label 20bit: 0〜1,048,575] [TC 3bit: 優先度] [S 1bit: 最後か] [TTL 8bit]

| 用語 | 意味 |
| --- | --- |
| PE / P / CE | 事業者の端 / 中継 / 顧客側ルータ |
| LSP | ラベルでつながる片方向の道 |
| FEC | 同じ扱いをする通信のまとまり(通常は宛先経路) |
| LFIB | ラベルの転送表(入ラベル → 出ラベル・IF) |
| PHP | 出口の1つ手前で外側ラベルを外し、出口の負荷を減らす |

- **push / swap / pop**: 入口で付け、中継で付け替え、出口側で外す
- **予約ラベル**: 0=明示的NULL、3=暗黙的NULL(PHPの合図)、16以降が通常
- **速さが目的ではない**: 現在はIP転送も同じ速度。価値はVPN分離と経路制御

**※ 用語**: TTL = ルータを通るたびに1減る数。0で捨てられる

## スライド4: ラベルの配布: LDPがIGPの経路に従って配る

**要旨**: IGPで全ルータのLoopbackに届くことが大前提。その上でLDPがラベルを割り当てる

```text
! P/PE共通
ip cef
mpls label protocol ldp
mpls ldp router-id Loopback0 force
!
interface Loopback0
 ip address 10.0.0.1 255.255.255.255
 ip ospf 1 area 0
!
interface TenGigabitEthernet0/1/0
 ip address 10.1.12.0 255.255.255.254
 ip ospf network point-to-point
 ip ospf 1 area 0
 mpls ip
 mpls mtu 9100
!
router ospf 1
 mpls ldp sync
!
# show mpls ldp neighbor
# show mpls forwarding-table
```

- **動作**: UDP646で隣を発見し、TCP646でセッションを張る。各自がFECごとにラベルを決め、隣へ知らせる
- **Loopbackは/32**: 集約するとLSPが途中で切れ、VPNが通らなくなる
- **LDP-IGP同期**: LDPが上がる前にIGPが経路を使うと、ラベルなしになりVPN通信が破棄される。同期設定で防ぐ
- **保護**: LDPの認証、対象IFの限定。顧客向けIFでは有効にしない
- **ping mpls**: # ping mpls ipv4 10.0.0.2/32 でLSP自体を試験できる。IPのpingが通ってもLSPが切れていることがある

## スライド5: MPLS L3VPN: 重複するアドレスを持つ顧客を1つの網に収容

**要旨**: VRFで受け、RDで一意にし、RTで配り先を決め、2段のラベルで運ぶ

【構成図】
- 箱: A社 東京 10.1/16、B社 東京 10.1/16、PE1 VRF A / B、MPLS網 (P)、PE2 VRF A / B、A社 大阪、B社 大阪
- 線: A社 東京 10.1/16 — PE1 VRF A / B (VRF A)
- 線: B社 東京 10.1/16 — PE1 VRF A / B (VRF B)
- 線: PE1 VRF A / B — MPLS網 (P) (2段ラベル)
- 線: MPLS網 (P) — PE2 VRF A / B
- 線: PE2 VRF A / B — A社 大阪
- 線: PE2 VRF A / B — B社 大阪

| 要素 | 役割 | 例 |
| --- | --- | --- |
| RD | 重複アドレスを一意にする(VPNv4経路) | 65000:101:10.1.0.0/16 |
| RT | どのVRFに取り込むかの印 | 65000:101 |
| VPNラベル | 出口PEがVRFを判別(内側) | PE2が割当 |
| 転送ラベル | 出口PEまで運ぶ(外側) | LDP/SRが割当 |
| MP-BGP | PE間でVPNv4経路とラベルを交換 | RR経由 |

**2段のラベル**

【パケットの図: 左から順】
- 網内のパケット: [Eth] [転送 外側] [VPN 内側] [IP] [データ]

**※ 用語**: MPLS = 札を付けて運ぶ、主に事業者の網の方式 / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド6: PEの設定例: VRF・MP-BGP・顧客との経路交換

**要旨**: 自社網をMPLS化する場合や、事業者側の動きを理解するときの基準

```text
vrf definition CUST-A
 rd 65000:101
 address-family ipv4
  route-target export 65000:101
  route-target import 65000:101
!
interface GigabitEthernet0/0/1
 vrf forwarding CUST-A
 ip address 172.31.1.1 255.255.255.252
!
router bgp 65000
 neighbor 10.0.0.100 remote-as 65000
 neighbor 10.0.0.100 update-source Loopback0
 address-family vpnv4
  neighbor 10.0.0.100 activate
  neighbor 10.0.0.100 send-community extended
 address-family ipv4 vrf CUST-A
  neighbor 172.31.1.2 remote-as 65010
  neighbor 172.31.1.2 activate
  neighbor 172.31.1.2 as-override
  neighbor 172.31.1.2 maximum-prefix 500 80
```

- **send-community extended**: RTは拡張コミュニティで運ぶ。これがないと相手が取り込めない
- **as-override**: 全拠点が同じAS(65010)の場合、AS-PATHの重複で破棄されるのを防ぐ。2回線の拠点ではSoO(拠点の印)でループを防止
- **RTの応用**: ハブ&スポーク型、共有サービス型、企業間接続(エクストラネット)をRTの組み合わせだけで作れる
- **CE側**: 普通のeBGPを話すだけ。MPLSの設定は不要
- **確認**: # show bgp vpnv4 unicast vrf CUST-A # show ip route vrf CUST-A

**※ 用語**: eBGP = 違うASと話すBGP / MPLS = 札を付けて運ぶ、主に事業者の網の方式 / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド7: L2VPNとその他のサービス: 同じ網で複数の用途を提供

**要旨**: IPだけでなく、Ethernetの線や面をそのまま延ばせる

| サービス | 提供するもの | 仕組み | 用途・注意 |
| --- | --- | --- | --- |
| L3VPN | 顧客別のルーティング網 | VRF+MP-BGP | 標準のIP-VPN |
| EoMPLS (VPWS) | 2地点のEthernet専用線 | 疑似回線 (PW) | 装置間の直結、移転時の延伸 |
| VPLS | 多地点のL2スイッチ | PWの網+MAC学習 | ループとBUMの制御が難点 |
| **EVPN** | L2/L3の両方 | MACをBGPで配る | VPLSの後継。両系同時利用が可能 |
| 6VPE / 6PE | IPv6の収容 | MP-BGP | IPv4の網を変えずにIPv6 |
| MVPN | マルチキャストの収容 | mLDP、P2MP | 映像配信 |

- **広域Ethernetとの関係**: 事業者の広域EthernetはVPLS/EVPNで作られることが多い。L2の範囲が全国に広がるため、顧客側でルータを置きL3で区切る

- **MTU**: ラベル2〜3段で8〜12バイト増える。L2VPNではさらに顧客のEthernetヘッダが加わる。網内は9000バイト以上にそろえる

**※ 用語**: MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト / BUM = 全員宛、行き先不明、マルチキャストの通信をまとめた呼び名 / EVPN = MACやIPの場所を、BGPで教え合う仕組み / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド8: QoSとトラフィックエンジニアリング

**要旨**: 優先度はTC(3ビット)に写され、経路はTEで最短以外も選べる

| TC/EXP | 網のクラス | 顧客のDSCP例 |
| --- | --- | --- |
| 5 | 音声(最優先、契約量まで) | EF |
| 4 | 映像 | AF41 |
| 2〜3 | 業務重要 | AF31、AF21 |
| 0 | 標準 | 0 |

| モデル | 内側と外側の扱い | 使う場面 |
| --- | --- | --- |
| Uniform | 網での変更を顧客側へ反映 | 自社網 |
| Pipe | 顧客の印は保存。出口は網の印で判断 | 事業者 |
| Short Pipe | 顧客の印を保存。出口は顧客の印で判断 | 事業者+顧客CEの制御 |

【構成図】
- 箱: PE1、P1 (10G)、P2 (10G)、P3 (100G)、P4 (100G)、PE2
- 線: PE1 — P1 (10G) (IGP最短)
- 線: P1 (10G) — P2 (10G)
- 線: P2 (10G) — PE2
- 線: PE1 → P3 (100G) (TE: 大容量)
- 線: P3 (100G) → P4 (100G)
- 線: P4 (100G) → PE2

- **TEの目的**: 空いている回線へ誘導、遅延の少ない道を指定、障害時50ms級の迂回(FRR)
- **RSVP-TE**: 道ごとに状態を全中継機器が持つ。数が増えると管理が重い
- **SR-TE**: 入口だけが道順を知る。中継機器に状態がない
- **企業での判断**: 回線が十分ならTEは不要。まずIGPコストとQoSで対応

**※ 用語**: DSCP = 優先度を表す、IPの見出しの印

## スライド9: Segment Routing: LDPとRSVP-TEを置き換える

**要旨**: IGPがラベル番号も一緒に配る。プロトコルが1つ減り、障害の要因も減る

| 観点 | LDP | RSVP-TE | SR-MPLS | SRv6 |
| --- | --- | --- | --- | --- |
| ラベル配布 | LDP | RSVP | **IGPの拡張** | IPv6アドレス自体 |
| 経路の指定 | 不可 | 可能 | 可能 | 可能 |
| 中継機器の状態 | あり | 多い | なし | なし |
| 高速迂回 | LFA(条件付き) | FRR | **TI-LFA(全形状)** | TI-LFA |
| ヘッダ | 4B | 4B | 4B×段数 | 16B〜(圧縮方式あり) |
| 導入状況 | 既存網の主流 | 縮小 | 新規の標準 | 大規模事業者・DC |

```text
segment-routing mpls
 connected-prefix-sid-map
  address-family ipv4
   10.0.0.1/32 index 1 range 1
!
router ospf 1
 segment-routing mpls
 segment-routing prefer
 fast-reroute per-prefix ti-lfa
!
# show segment-routing mpls state
```

- **SRGB**: 全機器で同じラベル範囲(例 16000〜23999)を使い、indexを足した値がそのルータの番号。16001ならルータ1
- **移行**: LDPと併存できる。全機器でSRを有効 → 優先順位をSRに切替 → LDPを停止、の3段階
- **企業網での位置づけ**: VXLAN EVPNと役割が重なる。DC/キャンパスはVXLAN、広域の自社網はSRという分け方が多い

**※ 用語**: VXLAN = L2の通信をUDPに包み、離れた所へ運ぶ方式 / EVPN = MACやIPの場所を、BGPで教え合う仕組み / MPLS = 札を付けて運ぶ、主に事業者の網の方式

## スライド10: 利用者側の設計: IP-VPNを使う企業が確認すること

**要旨**: 網の中は見えない。契約時の確認と、境界での監視がすべて

- **経路**: PEとの接続はBGPか静的か。受け取る経路数の上限、広告できる本数、デフォルト経路の扱い
- **冗長**: 2本を別のPE・別の局舎に収容できるか。同じ拠点の2回線でのループ防止方法
- **QoS**: クラス数、DSCPの対応、最優先の契約量、超過時に破棄か格下げか
- **MTU**: 1500を保証するか。IPsecを重ねる場合の実効値
- **保守**: 障害通知、計画工事の時間帯、故障回復の目標時間、網内遅延のSLA
- **拡張**: クラウド接続、インターネット接続、拠点追加の納期と費用

- **監視**: PEへのpingだけでは不十分。対向拠点のLoopbackまでIP SLAで測り、網内障害を検知する

- **暗号化**: 網は論理分離のみ。規程に応じてIPsec/DMVPN/GETVPNを重ねる。GETVPNは元のIPヘッダを保つため、網のQoSと経路をそのまま使える

**※ 用語**: SLA = 事業者が約束する品質と、守れないときの扱い / IP SLA = 機器が自分で、到達性や遅れを測る機能 / MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト / DSCP = 優先度を表す、IPの見出しの印

## スライド11: 切り分け: IPの到達性とLSPの到達性は別物

**要旨**: VPN通信だけ不通なら、ラベルの連鎖がどこかで切れている

【流れ図】
1. **1 CE-PE**: eBGP、VRFの経路
2. **2 VRF経路**: 相手拠点の経路があるか
3. **3 VPNv4**: RTの取込、次ホップ=相手PE
4. **4 LSP**: 相手PEのLoopbackへのラベル (強調)
5. **5 対向**: 相手PE側のVRFと戻り

| 症状 | 原因 | 確認 |
| --- | --- | --- |
| VRFに経路がない | RT不一致、拡張コミュニティ未送信 | show bgp vpnv4 unicast all |
| 経路はあるが不通 | LSP切断(LDP未確立、/32でない) | ping mpls ipv4、show mpls forwarding-table |
| 大きい通信だけ不通 | MPLS MTU不足 | ping vrf … size 1500 df-bit |
| 片方向 | 対向のRT、戻り側のLSP | 両PEで同じ確認 |
| tracerouteに中継が見えない | TTLの伝搬を無効化 | 仕様。no mpls ip propagate-ttl |
| 収束が遅い | IGPとLDPの同期、BFDなし | show mpls ldp igp sync |

**※ 用語**: BFD = 短い間隔で合図を送り、相手の故障を1秒前後で見つける / 収束 = 故障の後、全部の機器の経路がそろうまでの動き / MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト / TTL = ルータを通るたびに1減る数。0で捨てられる / MPLS = 札を付けて運ぶ、主に事業者の網の方式 / eBGP = 違うASと話すBGP / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド12: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 利用形態 | 事業者網 / 自社網 | 拠点WANはIP-VPN |
| VPN | VRF、RD、RTの番号 | 65000:業務番号 |
| IGP | OSPF/IS-IS、Loopback/32 | 全PE/Pで到達 |
| ラベル | LDP / SR | 新規はSR、範囲を統一 |
| MTU | 網内の値 | 9100以上 |
| QoS | TC対応、モデル | Pipe、4クラス |
| 冗長 | RR、PE、迂回 | RR2台、TI-LFA |

**参考規格・資料**

- **RFC 3031 / 3032**: MPLS構成 / ラベル
- **RFC 5036**: LDP
- **RFC 4364**: BGP/MPLS IP VPN
- **RFC 7432**: EVPN
- **RFC 8402 / 8660**: SR構成 / SR-MPLS
- **RFC 8986**: SRv6

**※ 用語**: MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト / EVPN = MACやIPの場所を、BGPで教え合う仕組み / MPLS = 札を付けて運ぶ、主に事業者の網の方式 / VRF = 1台の中で、経路表を部屋ごとに分けること
