# 資料17 ゲートウェイ冗長化　HSRP / VRRP / GLBP

仮想IPの仕組み・方式比較・タイマー・トラッキング・非対称対策・試験

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 12枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: 端末は経路制御をしない。だから「ゲートウェイのIPを止めない」仕組みが要る

- **仮想IPと仮想MAC**: 端末から見える相手を固定し、裏で装置だけ入れ替える
- **方式はHSRPかVRRP**: Cisco統一ならHSRPv2、他社混在ならVRRPv3
- **上流断も見る**: 装置が元気でもWANが切れていれば譲る。トラッキングが必須
- **戻りは待つ**: Preemptに遅延を付け、経路が戻る前の切替を防ぐ
- **STPと一致**: Activeの装置をSTPルートにそろえる
- **論理1台なら不要**: スタックやSVLではSVI自体が冗長になり、FHRPを省ける

**※ 用語**: SVL = 2台のCatalystを、1台に見せる機能 / SVI = VLANに付ける仮想のIF。interface Vlan10 のこと / VRRP = HSRPと同じ役目の、標準の方式 / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式

## スライド3: なぜ必要か: デフォルトゲートウェイは端末の単一障害点

**要旨**: 端末は1つのGWのIPとMACを覚え続けるため、装置が2台あるだけでは切り替わらない

【構成図】
- 箱: 端末 GW=10.1.10.1、L2SW、仮想IP .1 仮想MAC、L3SW-1 .2 Active、L3SW-2 .3 Standby
- 線: 端末 GW=10.1.10.1 — L2SW
- 線: L2SW — 仮想IP .1 仮想MAC
- 線: 仮想IP .1 仮想MAC — L3SW-1 .2 Active (応答)
- 線: 仮想IP .1 仮想MAC — L3SW-2 .3 Standby (待機)
- 線: L3SW-1 .2 Active — L3SW-2 .3 Standby (Hello)

- **平常時**: Activeが仮想IPへのARPに仮想MACで答え、転送も担当する
- **障害時**: Helloが途絶えるとStandbyが昇格。Gratuitous ARPでスイッチのMAC表を書き換える
- **端末側**: ARP表もGW設定も変わらない。TCPセッションも維持される
- **仮想MAC**: HSRPv1=0000.0c07.acXX、HSRPv2=0000.0c9f.fXXX、VRRP=0000.5e00.01XX

| 冗長化しない場合の代替 | 問題点 |
| --- | --- |
| 端末にGWを2つ設定 | OSの切替判定が遅く、復帰も不安定 |
| Proxy ARP | 端末のARPキャッシュが残る間は通信断 |
| 端末で動的ルーティング | サーバなら選択肢(BGP)。一般端末では非現実的 |

**※ 用語**: Proxy ARP = ルータが、よそのIPの代わりに自分のMACで答えること / 単一障害点 = そこが壊れると、全体が止まる場所 / VRRP = HSRPと同じ役目の、標準の方式 / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式

## スライド4: 方式比較: HSRP・VRRP・GLBP

**要旨**: 機能差は小さい。相互接続性、既存環境、IPv6対応で選ぶ

| 観点 | HSRPv2 | VRRPv3 | GLBP |
| --- | --- | --- | --- |
| 規格 | Cisco独自 | 標準 (RFC 9568) | Cisco独自 |
| 役割名 | Active / Standby | Master(Active) / Backup | AVG / AVF |
| 既定タイマー | Hello 3秒 / Hold 10秒 | 広告 1秒 / 断判定 約3.6秒(優先度100) | 3秒 / 10秒 |
| 仮想IPと実IP | 別のIPが必要 | 実IPと同じでも可(優先度255) | 別のIPが必要 |
| Preempt | 既定で無効 | 既定で有効 | 既定で無効(AVF側は有効) |
| マルチキャスト | 224.0.0.102 / UDP1985 | 224.0.0.18 / プロトコル112 | 224.0.0.102 / UDP3222 |
| IPv6 | 対応 (UDP2029) | 対応 | 対応 |
| 負荷分散 | VLAN別にActiveを分ける | 同左 | 1VLAN内で端末ごとに分散 |
| 採用の目安 | Cisco統一 | 他社混在・標準準拠 | 新規採用は非推奨。対応機種が減少 |

> **補足**: Catalyst 9000でのVRRPv3は fhrp version vrrp v3 を有効にして address-family 形式で設定する。GLBPは機種・版数で非対応があるため事前に確認する

**※ 用語**: VRRP = HSRPと同じ役目の、標準の方式 / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式

## スライド5: HSRPの状態遷移と選出: 優先度 → IPアドレスの順

**要旨**: 優先度が高いほうがActive。STPとは逆で「大きいほうが勝ち」

【流れ図】
1. **Initial**: 起動直後、IF停止
2. **Learn**: 仮想IPを未学習
3. **Listen**: Helloを受信、選外
4. **Speak**: 選出に参加
5. **Standby**: 次点。Activeを監視
6. **Active**: 仮想IPの転送を担当 (強調)

| 設定 | DIST-1 | DIST-2 | 理由 |
| --- | --- | --- | --- |
| 優先度 | 110 | 100 (既定) | 差は10以上。トラッキングの減算より小さく |
| Preempt | 有効+遅延 | 有効 | 復帰後に元の役割へ戻す |
| Hello / Hold | 1 / 3 秒 | 1 / 3 秒 | 両端一致。サブ秒はCPU負荷に注意 |
| 認証 | MD5 key-chain | 同じ | 不正な装置の割り込み防止 |
| グループ番号 | VLAN番号と同じ | 同じ | 管理しやすさ |

- **Preemptなし**: 最初に起動したほうがActiveのまま。切り戻しの瞬断を手動で管理したい場合の選択肢
- **両方Active**: Helloが届いていない。トランクのVLAN漏れ、ACL、VLAN不一致を疑う
- **グループ番号**: v1は0〜255、v2は0〜4095

**※ 用語**: HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式

## スライド6: 設定例: HSRPv2 + トラッキング + 遅延Preempt

**要旨**: 経路が安定してからActiveに戻す。起動直後の「通らないのに昇格」を防ぐ

```text
! DIST-1
key chain HSRP-KEY
 key 1
  key-string <共有鍵>
!
track 10 interface TenGigabitEthernet1/1/1 line-protocol
track 20 ip route 0.0.0.0 0.0.0.0 reachability
!
interface Vlan120
 ip address 10.1.120.2 255.255.255.0
 standby version 2
 standby 120 ip 10.1.120.1
 standby 120 timers 1 3
 standby 120 priority 110
 standby 120 preempt delay minimum 60 reload 180
 standby 120 authentication md5 key-chain HSRP-KEY
 standby 120 track 20 decrement 20
```

- **減算の計算**: 110−20=90 < 100 でDIST-2が昇格。減算が10以下だと同点以下にならず切り替わらない
- **遅延**: minimum 60=復帰から60秒待つ。reload 180=再起動後は180秒
- **track 20**: デフォルト経路の有無を監視。直接のIF断より広い障害を拾える
- **確認**: show standby brief、show track
- **DIST-2**: priority 100、preemptあり。トラッキングも同様に設定する

> **要確認**: HSRPの認証は構文がMD5中心で、鍵チェーンのSHA系対応は機種・版数に依存する。IOS XE 26.1以降はMD5が警告・制限対象になり得るため、対象版の設定ガイドで使える方式を確認する

**※ 用語**: HA = 2台で組み、片方が壊れても続ける構成 / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式

## スライド7: トラッキング設計: 何が切れたら譲るのかを決める

**要旨**: 下流リンク断・上流リンク断・網内障害で、必要な検知方法が違う

【構成図】
- 箱: WAN / コア、DIST-1 Active、DIST-2 Standby、アクセスSW
- 線: WAN / コア — DIST-1 Active (① 上流断)
- 線: WAN / コア — DIST-2 Standby
- 線: DIST-1 Active — DIST-2 Standby (② 装置間リンク)
- 線: アクセスSW — DIST-1 Active (③ 下流断)
- 線: アクセスSW — DIST-2 Standby

| 障害 | トラッキングなし | 対策 |
| --- | --- | --- |
| ① 上流リンク断 | Activeのまま。装置間リンクを迂回、なければ全断 | IF監視または経路監視で減算 |
| ② 装置間リンク断 | Helloがアクセス経由で届けば維持 | EtherChannelで二重化 |
| ③ 下流リンク断 | 迂回路をSTPが開くまで断 | Rapid PVST+で1秒以内 |
| ④ 網の奥の障害 | リンクは正常。検知できない | IP SLAで宛先を監視 |
| ⑤ 装置電源断 | Hold時間後に切替 | タイマー短縮、BFD連携 |

> **設計**: 装置間のL3リンクとOSPFがあれば、①は「迂回して通る」ため譲らなくてもよい。切替による瞬断と、余分な1段のどちらを許すかで決める

**※ 用語**: BFD = 短い間隔で合図を送り、相手の故障を1秒前後で見つける / IP SLA = 機器が自分で、到達性や遅れを測る機能 / RSTP系 = 輪を防ぐSTPの、切り替えが速い方式 / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド8: VRRPv3の設定例と相互接続時の注意

**要旨**: 広告間隔はセンチ秒またはミリ秒単位。両端の解釈違いに注意する

```text
fhrp version vrrp v3
!
interface Vlan130
 ip address 10.1.130.2 255.255.255.0
 vrrp 130 address-family ipv4
  address 10.1.130.1 primary
  priority 110
  timers advertise 1000
  preempt delay minimum 60
  track 20 decrement 20
 exit-vrrp
!
interface Vlan130
 ipv6 address 2001:db8:130::2/64
 vrrp 130 address-family ipv6
  address fe80::1 primary
  address 2001:db8:130::1/64
!
# show vrrp brief
```

- **VRIDの重複**: 同じL2内の別製品(FW、LB)が同じVRIDを使うと仮想MACが衝突する。台帳で管理
- **版数**: v2とv3は互換性がない。FW等がv2のみなら合わせる
- **認証なし**: v3には認証機能がない。L2の保護(ポート制御、ACL)で補う
- **Preemptが既定で有効**: 再起動後にすぐMasterへ戻る。遅延を必ず設定
- **IPv6**: 仮想リンクローカルを先に設定。端末はRAでこの値をGWに使う
- **断判定**: 3×広告間隔+(256−優先度)/256×間隔。1秒間隔・優先度100で約3.6秒

**※ 用語**: VRRP = HSRPと同じ役目の、標準の方式

## スライド9: 非対称経路とフラッディング: 帰りがStandbyから入る問題

**要旨**: 上流が等コストだと戻りの半分はStandbyに届く。通信はできるが負荷が増えることがある

【構成図】
- 箱: コア (ECMP)、DIST-1 Active、DIST-2 Standby、アクセス / 端末
- 線: アクセス / 端末 → DIST-1 Active (行き)
- 線: DIST-1 Active → コア (ECMP)
- 線: コア (ECMP) → DIST-2 Standby (戻り)
- 線: DIST-2 Standby → アクセス / 端末

- **何が起きるか**: DIST-2は端末のフレームを直接受けないため、MAC表(300秒)が先に消える。ARP表(4時間)は残るので、宛先MAC不明のままVLAN全体へ流れる
- **症状**: 無関係な端末にもトラフィックが届き、アクセスのアップリンクが混む

| 対策 | 方法 | 長所・短所 |
| --- | --- | --- |
| タイマーをそろえる | arp timeout 270 をSVIに設定 | 最も簡単。ARPの量は増える |
| 戻りを片寄せ | DIST-2のOSPFコストを大きく | 対称になり解析も容易。片側に集中 |
| VLANをSW内に閉じる | L3アクセス、VLANを1台に | 構成変更が必要。根本対策 |
| 論理1台にする | StackWise Virtual | FHRP自体が不要になる |

**※ 用語**: フラッディング = 行き先の口が分からず、同じVLANの全部の口へ流すこと / ECMP = 同じ遠さの道が2本以上あり、分けて使うこと / 非対称経路 = 行きと帰りで、違う道を通ること / SVL = 2台のCatalystを、1台に見せる機能 / SVI = VLANに付ける仮想のIF。interface Vlan10 のこと

## スライド10: FHRPを使わない構成: 論理1台・エニーキャストGW

**要旨**: 新規設計では、まずFHRPをなくせないか検討する

| 方式 | 仕組み | 切替時間の目安 | 長所 | 短所 |
| --- | --- | --- | --- | --- |
| HSRP / VRRP | 2台で仮想IPを共有 | 1〜3秒(調整時) | 機器が独立。版数を別々に更新可 | 片側待機、設定が2倍 |
| スタック / SVL | 制御部が1つ。SVIは1個 | 1秒未満〜 | 設定が1台分、全リンク利用 | 共通の不具合・更新の影響が全体 |
| エニーキャストGW (VXLAN EVPN、SD-Access) | 全リーフが同じIP・MACを持つ | リーフ単体で完結 | 端末が移動してもGWが常に直近 | ファブリックの導入が前提 |
| vPC + HSRP (Nexus) | 両方が転送する | 1秒未満 | 待機がない | NX-OSの設計知識 |

- **選び方**: DIST更新でCatalyst 9400/9500/9600の同型2台ならSVL。機種が違う、または片系ずつ独立させたいならHSRP
- **障害の質**: HSRPは「装置の独立」、スタックは「運用の単純さ」に価値がある。変更ミスの影響範囲も比較する

- **更新作業**: HSRPなら片系を先に更新し、優先度を下げて切り替えられる。スタックはISSU/xFSUの対応条件を確認

**※ 用語**: エニーキャスト = 同じIPを複数台に付け、近い1台に届ける方法 / VXLAN = L2の通信をUDPに包み、離れた所へ運ぶ方式 / EVPN = MACやIPの場所を、BGPで教え合う仕組み / ISSU = 動かしたまま、OSを更新する方法 / SVL = 2台のCatalystを、1台に見せる機能 / SVI = VLANに付ける仮想のIF。interface Vlan10 のこと / VRRP = HSRPと同じ役目の、標準の方式 / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式

## スライド11: 切替試験: 断時間を実測し、復帰時の挙動も確認する

**要旨**: 「切り替わる」だけでなく「戻るときに切れないか」を合格基準に入れる

| No | 試験 | 操作 | 期待値(例) |
| --- | --- | --- | --- |
| 1 | Active装置断 | 電源OFF | 断3秒以内、DIST-2がActive |
| 2 | 上流リンク断 | WAN側IFを抜線 | 断3秒以内、優先度90に低下 |
| 3 | 下流リンク断 | アクセス向きを抜線 | 断1秒以内、STPが迂回 |
| 4 | 網奥の障害 | 監視先を停止 | トラッキングで切替 |
| 5 | 復帰 | 電源ON | 遅延後に復帰、断1秒以内 |
| 6 | 再起動 | 計画停止手順で切替 | 断0〜1回 |

```text
! 計画停止の前にActiveを譲る
interface Vlan120
 standby 120 priority 80
!
! 端末から連続ping (Windows)
> ping -t 10.9.9.9
! 0.1秒間隔 (Linux)
$ ping -i 0.2 10.9.9.9 | ts
!
# show standby brief
# debug standby terse
```

> **補足**: pingの欠落数×間隔が断時間。pingだけでなくTCP(ファイルコピーや業務画面)でも確認する。FWを挟む場合はセッション同期の有無で結果が変わる

## スライド12: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 方式 | HSRPv2 / VRRPv3 / 不要 | Cisco統一→HSRPv2 |
| Active配置 | VLANごと、STPルートと一致 | 全VLAN DIST-1 |
| タイマー | Hello/Hold | 1秒/3秒 |
| Preempt | 有無と遅延 | 60秒、再起動後180秒 |
| トラッキング | 対象と減算値 | デフォルト経路、−20 |
| IP消費 | 実IP2+仮想1 | .1仮想、.2/.3実 |
| グループ番号 | VRID重複の確認 | VLAN番号、FWと別番号 |

**参考規格・資料**

- **RFC 9568**: VRRPv3(RFC 5798を置換)
- **RFC 2281**: HSRPv1(参考情報)
- **Cisco**: First Hop Redundancy Protocols設定ガイド
- **Cisco**: キャンパスLANの高可用設計ガイド

**※ 用語**: VRRP = HSRPと同じ役目の、標準の方式 / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式
