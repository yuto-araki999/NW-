# 資料57 データセンターNW: NexusとvPC

NX-OSの違い・vPCの仕組みと設定・整合性・障害時の動作・L3接続・更新・スパインリーフへの発展

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 15枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: Nexusは「2台を独立させたまま、下位からは1台に見せる」。Catalystのスタックとは考え方が逆

- **機能は使う分だけ有効化**: feature を入れないとコマンドも出ない
- **vPCは制御が2つ**: 設定も2台分。だから片方ずつ更新できる
- **3つの部品を理解する**: Peer-link、Peer-keepalive、メンバーポート
- **設定の不一致が最大の敵**: 重要項目が違うと、vPCが止まる
- **片側だけの接続に注意**: Peer-link断のとき、つながった側で運命が分かれる
- **次の段階はVXLAN**: vPCはリーフの冗長として、その後も使い続ける

**※ 用語**: Keepalive = 無通信でも「まだいます」と送る、小さな合図 / VXLAN = L2の通信をUDPに包み、離れた所へ運ぶ方式

## スライド3: CatalystとNexusの違い: 操作でつまずく点

**要旨**: IOS XEの経験があれば8割は同じ。残り2割で事故が起きる

| 項目 | IOS XE (Catalyst) | NX-OS (Nexus) |
| --- | --- | --- |
| 機能の有効化 | 最初から使える | **feature lacp、feature vpc など**が必要 |
| ポート名 | Gi1/0/1、Te1/1/1 | 速度に関係なく Ethernet1/1 |
| ポートの既定 | L2 (スイッチ) | 機種・初期設定による。L3の場合あり |
| 管理ポート | Mgmt-vrf | VRF **management** (mgmt0) |
| 冗長 | スタック、SVL | スタックなし。**vPC** |
| 設定の保存 | write memory | copy running-config startup-config |
| 戻し方 | archive / configure replace | **checkpoint / rollback** |
| 確認コマンド | do show … (設定モード) | 設定モードでもそのまま show |
| マスク表記 | 255.255.255.0 | /24 も使える |
| MTU (L2) | system mtu | ポートごとの mtu 9216 (機種で方式が異なる) |
| STP | rapid-pvst (設定) | rapid-pvst が既定。Bridge Assuranceあり |

**※ 用語**: MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト / SVL = 2台のCatalystを、1台に見せる機能 / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド4: NX-OSの基本操作: 保存地点を作ってから触る

**要旨**: checkpointを使うと、作業前の状態へまとめて戻せる

**最初に入れるもの**

```text
! 必要な機能を有効化
feature lacp
feature vpc
feature interface-vlan
feature hsrp
feature ospf
feature lldp
!
! 管理
vrf context management
 ip route 0.0.0.0/0 10.254.10.1
interface mgmt0
 ip address 10.254.10.11/24
!
# show feature | include enabled
# ping 10.254.0.10 vrf management
```

**保存地点と巻き戻し**

```text
! 作業前の保存地点
# checkpoint BEFORE-0122
!
! 差分の確認
# show diff rollback-patch
    checkpoint BEFORE-0122
    running-config
!
! 戻す (途中で失敗したら全部やめる)
# rollback running-config
    checkpoint BEFORE-0122 atomic
!
# copy running-config startup-config
# show running-config diff
```

- **featureを消すと設定も消える**: no feature vpc は、関連する設定をすべて削除する。自動で保存地点が作られるが、通信は止まる

- **VRFの指定**: ping、ssh、copy は既定でdefault VRFを使う。管理側へ出すときは vrf management を付ける

**※ 用語**: VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド5: vPCの構成部品: 名前と役割

**要旨**: どの線が何のためにあるかを説明できれば、障害時の動作も予測できる

【構成図】
- 箱: Nexus-A (primary)、Nexus-B (secondary)、Peer-keepalive (管理網・別経路)、サーバ / アクセスSW、片側接続
- 線: Nexus-A (primary) — Peer-keepalive (管理網・別経路)
- 線: Peer-keepalive (管理網・別経路) — Nexus-B (secondary)
- 線: Nexus-A (primary) — Nexus-B (secondary) (Peer-link)
- 線: Nexus-A (primary) — サーバ / アクセスSW (vPC 20)
- 線: Nexus-B (secondary) — サーバ / アクセスSW (vPC 20)
- 線: Nexus-A (primary) — 片側接続

| 部品 | 役割 | 設計 |
| --- | --- | --- |
| ドメインID | 組の番号。仮想MACの元になる | **接続する組同士で重複させない** |
| Peer-link | MAC・状態の同期、片側障害時の通路 | 2本以上。別モジュール |
| Peer-keepalive | 相手の生存確認だけ | Peer-linkと**別の経路** |
| メンバーポート | 下位への束 | 両側で同じ番号に |
| Orphanポート | vPC VLANの片側接続 | なるべく作らない |

- **Peer-linkの帯域**: 通常はほとんど流れない。片側の上位が切れたときに流れる量で決める。上位回線の合計と同等が安全

- **keepaliveの経路**: mgmt0を管理SW経由でつなぐか、専用線 + 専用VRF。Peer-linkの上を通すと、同時に切れて意味がない

**※ 用語**: Keepalive = 無通信でも「まだいます」と送る、小さな合図 / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド6: vPCの動作の原則: なぜループしないか

**要旨**: 2台が同時に転送しても、同じフレームが2回届かない仕組みがある

- **ループ防止の規則**: Peer-linkから受けたフレームは、vPCのメンバーポートへは出さない (相手側が全断のときだけ例外)
- **手元優先**: 各装置は、自分のメンバーポートがあればそこから出す。Peer-linkを通さない
- **情報の同期**: MAC、ARP、IGMPの表をPeer-link経由で交換。片方で学習すれば両方が知る

| 観点 | スタック / SVL | vPC |
| --- | --- | --- |
| 制御 | 1つ | **2つ** (それぞれ動く) |
| 設定 | 1か所 | 2台に同じ内容を入れる |
| 更新 | 同時、またはISSU | **1台ずつ**。もう1台が全通信を担う |
| 制御の不具合 | 全体に波及しやすい | 片方で止まりやすい |
| HSRP | 不要 (GWは1つ) | 必要。ただし**両方が転送する** |
| 経路の隣接 | 1台分 | 2台分 |
| 設定の不一致 | 起きない | 起きる。整合性チェックで検出 |

- **HSRPが両方動く理由**: 待機側も仮想MAC宛を受けたら自分で転送する。実質Active/Active
- **タイマーは既定でよい**: HSRPのhelloを短くしても効果はほぼない

**※ 用語**: IGMP = 端末が「この番組を見たい」とルータに伝える約束 / ISSU = 動かしたまま、OSを更新する方法 / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式 / SVL = 2台のCatalystを、1台に見せる機能

## スライド7: 設定例: 2台のNexusとサーバ接続

**要旨**: 2台で違うのはkeepaliveのアドレスと役割の優先度だけ。他は同じにする

**ドメイン (Nexus-A)**

```text
vrf context VPC-KA
interface Ethernet1/47
 no switchport
 vrf member VPC-KA
 ip address 10.255.255.1/30
 no shutdown
!
vpc domain 10
 role priority 100
 peer-keepalive destination 10.255.255.2
    source 10.255.255.1 vrf VPC-KA
 peer-switch
 peer-gateway
 layer3 peer-router
 ip arp synchronize
 delay restore 150
 auto-recovery
```

**Peer-linkとメンバー**

```text
interface Ethernet1/53-54
 channel-group 1 mode active
interface port-channel1
 switchport mode trunk
 switchport trunk allowed vlan 10-99
 spanning-tree port type network
 vpc peer-link
!
interface Ethernet1/20
 description SV-ESX01
 switchport mode trunk
 switchport trunk allowed vlan 10,20
 channel-group 20 mode active
interface port-channel20
 spanning-tree port type edge trunk
 vpc 20
```

> **設計**: Peer-linkの許可VLANは、すべてのvPCで使うVLANを含める。片方の装置だけVLANを作り忘れると、そのVLANだけが止まる。追加の順番は「両方でVLAN作成 → Peer-link → メンバー」

**※ 用語**: Keepalive = 無通信でも「まだいます」と送る、小さな合図

## スライド8: オプションの意味と推奨

**要旨**: 名前が似ていて混同しやすい。何を防ぐための設定かで覚える

| 設定 | 防ぐ問題 | 推奨 |
| --- | --- | --- |
| peer-switch | STPのルートが切り替わるときの停止 | 両方に設定。STPの優先度も同じ値に |
| peer-gateway | 相手の実MAC宛のフレームが捨てられる (一部のNAS、LB) | 両方に設定 |
| layer3 peer-router | vPC越しのルーティング隣接が不安定 | vPC越しにOSPF等を使う場合。peer-gatewayを先に |
| ip arp synchronize | 復旧直後のARP解決待ち | 設定する |
| delay restore | 経路が整う前にポートが開き、通信が捨てられる | 既定30秒。経路の収束時間に合わせて延ばす |
| delay restore interface-vlan | SVIが多いときの早すぎる復帰 | 既定10秒。SVIが約1,000なら45秒が例 |
| auto-recovery | 停電後に1台だけ起動し、vPCが上がらない | 設定する (まれに両方が主になる危険も理解) |
| role priority | 意図しない側が主になる | 小さい方が優先。後から変えても自動では切り替わらない |
| graceful consistency-check | 不一致のとき両方止まる | 既定で有効。副側だけを止める |

**※ 用語**: 収束 = 故障の後、全部の機器の経路がそろうまでの動き / SVI = VLANに付ける仮想のIF。interface Vlan10 のこと

## スライド9: 整合性チェック: 2台の設定の食い違い

**要旨**: Type 1は通信停止、Type 2は動くが不安定。変更は必ず2台セットで行う

| 種類 | 主な項目 | 不一致のときの動作 |
| --- | --- | --- |
| **Type 1 (全体)** | STPのモード、VLANごとのSTP有効/無効、Port type、MSTの領域設定 | 副側のvPCポートが停止 |
| **Type 1 (IFごと)** | LACPモード、速度、MTU、トランク/アクセス、ネイティブVLAN | そのvPCの副側が停止 |
| Type 2 | 許可VLAN、SVIの有無、ACL、QoS、HSRPの設定 | 通信は続くが、経路や動作が片寄る |

```text
# show vpc brief
# show vpc consistency-parameters global
# show vpc consistency-parameters vpc 20
# show vpc consistency-parameters vlans
!
! 変更の前に、入れてよいか確認
# show vpc consistency-parameters
    interface port-channel 20
```

- **変更の順番**: Type 1の項目 (MTU、STPなど) は、片方を変えた瞬間に不一致になる。停止時間を取って2台を続けて変更する
- **自動化が向く**: 同じ設定を2台に入れる作業は、テンプレート化すると不一致がなくなる
- **定期点検**: show vpc brief の「Type-2 consistency status」も監視する。失敗していても通信は続くため、気付きにくい

**※ 用語**: EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束 / MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト / SVI = VLANに付ける仮想のIF。interface Vlan10 のこと / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式

## スライド10: 障害時の動作: どの線が切れると何が起きるか

**要旨**: 設計の良し悪しは、この表を全員が説明できるかで分かる

| 切れたもの | 動作 | 通信への影響 |
| --- | --- | --- |
| メンバーポート1本 | 残りのリンクへ分散し直す | 数百ms以下 |
| Nexus 1台が停止 | もう1台が全通信を担う | ほぼなし。片側接続の機器は断 |
| **Peer-linkだけ** | 副側がvPCポートとSVIを自分で止める | 主側で継続。副側だけにつないだ機器は**孤立** |
| Peer-keepaliveだけ | 何も止まらない。ログのみ | なし。**すぐ直す** |
| keepalive → その後にPeer-link | 両方が「自分が主」と判断 (dual-active) | MACの乱れ、通信の重複・断 |
| 同時停電 → 1台だけ復旧 | auto-recoveryなしではvPCが上がらない | 設定していれば一定時間後に復旧 |
| 上位回線 (片側) | Peer-link経由で相手から出る | 帯域に注意。経路のコストで調整 |

- **副側の片側接続を守る**: FWやLBなどActive/Standbyの機器は、ポートに vpc orphan-port suspend を付ける。Peer-link断のとき副側のポートが落ち、機器側で切替が起きる

- **試験項目**: ①Peer-link断 ②keepalive断 ③1台停止 ④1台復旧 ⑤両方停止から1台だけ起動。④の復旧時の断が見落とされやすい

**※ 用語**: Keepalive = 無通信でも「まだいます」と送る、小さな合図 / SVI = VLANに付ける仮想のIF。interface Vlan10 のこと

## スライド11: L3機器・FWのつなぎ方: vPCで迷う場所

**要旨**: ルータやFWがOSPF等で隣接を作る場合、普通のvPCでは不安定になることがある

**推奨: 個別のL3リンク + ECMP**

【構成図】
- 箱: Nexus-A、Nexus-B、FW / ルータ
- 線: Nexus-A — Nexus-B (Peer-link)
- 線: Nexus-A — FW / ルータ (L3リンク 1)
- 線: Nexus-B — FW / ルータ (L3リンク 2)

**可: 静的経路 → HSRPの仮想IP宛**

【構成図】
- 箱: Nexus-A、Nexus-B、FW (静的経路)
- 線: Nexus-A — Nexus-B (Peer-link)
- 線: Nexus-A — FW (静的経路) (vPC)
- 線: Nexus-B — FW (静的経路) (vPC)

| 相手 | 勧める接続 | 理由 |
| --- | --- | --- |
| ルータ、L3スイッチ | 装置ごとの独立したL3リンク | 隣接が単純。障害の切替も速い |
| FW (静的経路) | vPC。次の宛先はHSRPの仮想IP | どちらのNexusに届いても転送される |
| FW (OSPF / BGP) | L3リンク。無理なら layer3 peer-router を有効に | 有効にしないと片方の隣接が上がらない |
| Active/Standbyの機器 | 装置ごとに別のvPC、または片側接続 + orphan suspend | 2台を1つの束にしない |
| LB、NAS | vPC + peer-gateway | 実MAC宛に返す機器への対策 |

**※ 用語**: ECMP = 同じ遠さの道が2本以上あり、分けて使うこと / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式

## スライド12: 更新と交換: 1台ずつ、保護された状態で

**要旨**: vPCの一番の利点。ただし「もう1台が健全」の確認を省くと全断する

【流れ図】
1. **1 確認**: show vpc、整合性、片側接続の一覧
2. **2 副側を更新**: 相手が全通信を担う
3. **3 復帰待ち**: delay restore の後、全vPCがup (強調)
4. **4 主側を更新**: 役割が入れ替わる
5. **5 点検**: 整合性、経路、隣接

| 系列 | 強化版の最初の修正版 (2026年10月) | 推奨 (2026年秋時点) |
| --- | --- | --- |
| 10.3以前 | 10.3(10) | 旧機種のみ 10.3(8)M |
| 10.4 | 10.4(8) | 旧機種のみ 10.4(7)M |
| **10.5** | 10.5(6) | **10.5(6)M** |
| **10.6** | 10.6(4) | **10.6(4)M** |

- **強化版**: 2026年10月7日公開。設定に関係なく影響し、standaloneのNexus 9000も対象
- **推奨と強化版のずれ**: 10.3と10.4では、推奨一覧の版が強化版より古い。安全面を優先するなら強化版以降を選ぶ
- **M と F**: Mは維持版、Fは機能追加版。通常はMを選ぶ
- **交換時の順番**: keepalive → Peer-link → 役割の確認 → メンバー → 片側接続 → L3 の順に上げる

> **要確認**: 推奨版は頻繁に変わる。10.4(6)M/10.4(7)Mから10.6(x)へは10.5(4)Mを経由するなど、更新経路の指定もあるため、最新の更新ガイドで確認する

**※ 用語**: Keepalive = 無通信でも「まだいます」と送る、小さな合図

## スライド13: スパインリーフへの発展: vPCだけで足りるか

**要旨**: ラックが増え、VLANを全体に延ばしたくなったら、VXLANを検討する時期

| 観点 | vPC + L2 (従来型) | VXLAN EVPN (NX-OS) | ACI |
| --- | --- | --- | --- |
| 規模の目安 | 2〜4台、10ラック程度まで | 数十〜数百台 | 同左 |
| VLANの延伸 | トランクで延ばす (STPの範囲も広がる) | L3の上に必要な分だけ | 同左。EPG単位 |
| 経路の利用 | 2台まで | スパインの数だけ (4〜8) | 同左 |
| 設定の方法 | 1台ずつCLI | テンプレート、Nexus Dashboard | APICで一括 |
| 必要な知識 | L2/L3、vPC | + BGP EVPN、VXLAN | + ACIの用語と考え方 |
| セグメント分離 | VLAN、VRF、ACL | VRF、VNI、ACL | コントラクト |

- **移行の道筋**: 今のvPCの組を「最初のリーフの組」として残し、スパインを足す。サーバ側のLACP設定は変えずに済む
- **新しい冗長方式**: VXLAN環境では、Peer-linkの専用線を省くファブリックピアリングや、標準規格のESIもある

- **小規模なら無理をしない**: サーバ20台・ラック2本なら、vPCのNexus 2台で十分。運用できる人数で決める
- **ACIとの関係**: ACIのリーフ2台も、Peer-linkなしのvPCを組む。考え方はここで学んだものと同じ

**※ 用語**: スパインリーフ = 背骨役と葉役の2段で、全部を同じ遠さにする形 / VNI = VXLANの中の、部屋の番号 / EPG = ACIで、同じ扱いをする端末のグループ / コントラクト = ACIで、グループの間の許可を書いた約束 / EVPN = MACやIPの場所を、BGPで教え合う仕組み / APIC = ACIの全体を管理する装置 / VXLAN = L2の通信をUDPに包み、離れた所へ運ぶ方式 / VRF = 1台の中で、経路表を部屋ごとに分けること / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド14: 切り分け: vPCの状態から順に見る

**要旨**: 最初の1コマンドは show vpc brief。ここに原因の入口がほぼ出る

【流れ図】
1. **1 全体**: show vpc brief
2. **2 役割**: show vpc role
3. **3 整合性**: consistency-parameters (強調)
4. **4 束**: show port-channel summary
5. **5 MAC・ARP**: 両方の装置で比較
6. **6 STP・経路**: ルート、隣接

| 症状 | 原因の候補 | 確認・対処 |
| --- | --- | --- |
| 特定のvPCだけ副側がdown | Type 1の不一致 | MTU、LACP、速度を2台で比較 |
| 全vPCの副側がdown | Peer-link断、全体の不一致 | Peer-linkの状態、STPのモード |
| vPCが上がらない (再起動後) | delay restore 中、auto-recoveryなし | show vpc brief のタイマー表示 |
| 相手が見つからない | keepaliveのVRF・IPの誤り | show vpc peer-keepalive |
| 半分の通信だけ失敗 | 片方だけVLANがない、peer-gatewayなし | show vlan、show vpc consistency … vlans |
| 下位でMACFLAP | サーバ側が束ねていない、dual-active | チーミング方式、keepaliveの履歴 |
| OSPFが片方だけ上がらない | vPC越しの隣接 | layer3 peer-router またはL3リンク |
| 2組のvPCをつなぐと不安定 | **ドメインIDの重複** | 組ごとに別の番号へ (停止を伴う) |

**※ 用語**: MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト / Keepalive = 無通信でも「まだいます」と送る、小さな合図 / VRF = 1台の中で、経路表を部屋ごとに分けること / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド15: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| ドメインID | 全組で重複しない番号 | 10、20、30 |
| keepalive | 経路、VRF | 専用線 + VPC-KA |
| Peer-link | 本数、モジュール | 100G×2、別モジュール |
| STP | 優先度、peer-switch | 2台とも同じ値 |
| 復帰時間 | delay restore | 150秒 (経路収束に合わせる) |
| 片側接続 | 一覧、suspendの要否 | FW・LBは設定 |
| 試験 | 障害と**復旧**の5項目 | 断の秒数を記録 |

**参考規格・資料**

- **Cisco**: Nexus 9000 vPCの理解と設定 (ベストプラクティス)
- **Cisco**: vPC設計・設定ガイド (NX-OS 10.5 / 10.6)
- **Cisco**: Nexus 9000 推奨リリース
- **Cisco**: NX-OS セキュリティ強化リリース 2026年10月
- **Cisco**: NX-OS アップグレード/ダウングレードガイド
- **RFC 7432 / 8365**: EVPN / VXLANへの適用

**※ 用語**: Keepalive = 無通信でも「まだいます」と送る、小さな合図 / 収束 = 故障の後、全部の機器の経路がそろうまでの動き / VXLAN = L2の通信をUDPに包み、離れた所へ運ぶ方式 / EVPN = MACやIPの場所を、BGPで教え合う仕組み / VRF = 1台の中で、経路表を部屋ごとに分けること
