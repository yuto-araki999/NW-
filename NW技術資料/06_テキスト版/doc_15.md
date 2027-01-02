# 資料15 EtherChannel / LACP

束ねる条件・LACPの動作・ハッシュ・複数筐体・L3・設定・障害と切り分け

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 13枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: 複数のリンクを1本に見せ、帯域と冗長を両立する。基本は「LACP active・2本以上・別装置へ」

- **STPのブロックがなくなる**: 論理的に1本なのでループにならない
- **LACPを使う**: 誤配線や設定の不一致を検出し、束に入れない
- **1通信は1本**: 分散の単位はフロー。1本のコピーは速くならない
- **条件は全部同じ**: 速度、VLAN、モードがそろわないと束ねられない
- **別筐体へ束ねる**: スタック、SVL、vPCなら装置故障にも耐える
- **1本切れたときを計算**: 残りで収容できるか、経路コストが変わるかを確認

**※ 用語**: SVL = 2台のCatalystを、1台に見せる機能 / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド3: なぜ束ねるのか: STP・ECMPとの違い

**要旨**: 同じ2本のリンクでも、使い方によって帯域と切替時間が変わる

**STP: 1本は待機**

【構成図】
- 箱: SW-A、SW-B、使用、ブロック
- 線: SW-A — 使用
- 線: 使用 — SW-B
- 線: SW-A — ブロック
- 線: ブロック — SW-B

**EtherChannel: 両方使用**

【構成図】
- 箱: SW-A、SW-B
- 線: SW-A — SW-B (Po1 (2本))

**ECMP: L3で両方使用**

【構成図】
- 箱: L3-A、L3-B、経路1、経路2
- 線: L3-A — 経路1
- 線: 経路1 — L3-B
- 線: L3-A — 経路2
- 線: 経路2 — L3-B

| 観点 | STP | EtherChannel | ECMP |
| --- | --- | --- | --- |
| 使える帯域 | 1本分 | 全部 | 全部 |
| 1本断の切替 | 数百ms〜数秒 | 数百ms以下 | 数百ms〜1秒 |
| L2 / L3 | L2 | どちらも | L3のみ |
| 相手の台数 | 複数 | 1台(論理) | 複数 |
| 経路表・隣接 | 影響なし | 1つのまま | リンクごとに隣接が必要 |
| 向く場所 | 保険 | SW間、サーバ、FW | L3ファブリック、WAN |

**※ 用語**: ECMP = 同じ遠さの道が2本以上あり、分けて使うこと / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド4: LACPの動作: 相手の情報を確かめてから束ねる

**要旨**: LACPDUを交換し、同じ相手・同じ束のリンクだけを有効にする

【やり取りの図: 登場者 = SW-A (active)、SW-B (active)】
1. SW-A (active) → SW-B (active): LACPDU: 装置ID、束の番号(key)、ポート優先度
2. SW-B (active) → SW-A (active): LACPDU: 自分の情報と、受け取った相手の情報
3. (SW-A (active)の中) 相手が同じ装置・同じkeyか照合
4. SW-A (active) → SW-B (active): 同期 (Synchronization) → 収集 → 配布
5. SW-B (active) → SW-A (active): 以後、定期的に交換 (slow 30秒 / fast 1秒)

| 組み合わせ | 結果 |
| --- | --- |
| active – active | 成立(推奨) |
| active – passive | 成立 |
| passive – passive | **成立しない** |
| on – on | 成立。確認なしで束ねる |
| on – active | 成立しない。ループや断の危険 |

- **検知時間**: 相手が無言になったとき、slowは90秒、fastは3秒。メディアコンバータを挟む区間はfastが有効
- **最大本数**: 1束で動作8本。LACPでは16本まで登録し、残りは待機(hot-standby)にできる

- **優先度**: lacp port-priority(小さいほど優先)で動作する8本を選ぶ。装置優先度が小さい側が決定権を持つ
- **UDLDとの関係**: LACP自体が片方向断を検出できる。onの場合だけUDLDが必要

**※ 用語**: UDLD = 片方向だけ切れた光の線を、見つける機能 / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド5: 分散のハッシュ: 均等にならない理由

**要旨**: 「2本束ねたのに片方だけ90%」は故障ではなく、通信の組み合わせの偏り

| ハッシュ材料 | 均等になりやすい通信 | 片寄る例 |
| --- | --- | --- |
| 送信元MAC | 端末が多数 → 1台 | ルータからの通信(MACが1つ) |
| 宛先MAC | 1台 → 多数 | デフォルトGW宛(宛先MACが同じ) |
| 送信元・宛先IP | 多数 ↔ 多数 | NATの内側、バックアップ1対1 |
| **IP+L4ポート** | ほとんどの場合 | 1つの巨大な通信、暗号化トンネル |

| 本数 | 8つの枠の割当 (例) | 理論上の最大の偏り |
| --- | --- | --- |
| 2本 | 4 : 4 | 均等 |
| 3本 | 3 : 3 : 2 | 片方が1.5倍 |
| 4本 | 2 : 2 : 2 : 2 | 均等 |
| 8本 | 1ずつ | 均等 |

```text
port-channel load-balance src-dst-mixed-ip-port
!
# show etherchannel load-balance
# test etherchannel load-balance interface
    Po1 ip 10.1.1.10 10.2.1.20
# show interfaces Po1 counters etherchannel
```

- **両端は別々に決める**: 行きは送信側スイッチ、戻りは相手側のハッシュ。片方だけ片寄ることがある
- **本数は2・4・8**: 枠数で割り切れる本数にする(機種により256枠などで影響は小さくなる)
- **1通信の上限**: 10G×2でも、1つのファイルコピーは10Gが上限。25Gへの更新の方が効く場合がある

## スライド6: 束ねる条件: 1つでも違うと入らない

**要旨**: メンバー個別ではなく、Port-channel側に設定して反映させるのが事故の少ない方法

| そろえる項目 | 違う場合の表示・症状 |
| --- | --- |
| 速度・全二重 | (s) suspended。1Gと10Gは混在不可 |
| アクセス / トランクの別 | (I) individual または suspended |
| アクセスVLAN / 許可VLAN | suspended。特定VLANだけ不通 |
| ネイティブVLAN | suspended、CDPの不一致ログ |
| L2 / L3の別 (switchport) | 束に入らない |
| MTU | suspended または大きい通信だけ不通 |
| STPの設定 (cost、guard) | suspended |
| 一部のACL等 | 機種により不可 |

```text
# show etherchannel summary
Flags: D-down P-bundled in port-channel
       I-stand-alone s-suspended
       H-Hot-standby R-Layer3 S-Layer2
       U-in use
Group Port-channel Protocol Ports
1     Po1(SU)      LACP  Te1/0/1(P)
                         Te2/0/1(P)
2     Po2(SD)      LACP  Te1/0/2(s)
# show lacp neighbor
# show interfaces status err-disabled
```

> **注意**: 稼働中にメンバーポートだけ設定を変えると、不一致で束から外れる。許可VLANの追加は必ず interface Port-channel で行い、反映後に show etherchannel summary を確認する

**※ 用語**: MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド7: 設定例: L2トランク・L3・サーバ向け

**要旨**: 先に番号を割り当て、両端がそろってからポートを開ける

```text
! L2トランク (スタックの別メンバー)
interface range Te1/1/1 , Te2/1/1
 description to DIST Po1
 switchport mode trunk
 switchport nonegotiate
 switchport trunk allowed vlan 120,130
 channel-protocol lacp
 channel-group 1 mode active
 lacp rate fast
!
interface Port-channel1
 switchport mode trunk
 switchport nonegotiate
 switchport trunk allowed vlan 120,130
 port-channel min-links 1
```

```text
! L3 (機器間)
interface range Te1/1/3 - 4
 no switchport
 no ip address
 channel-group 3 mode active
interface Port-channel3
 no switchport
 ip address 10.255.3.0 255.255.255.254
 ip ospf network point-to-point
 ip ospf cost 100
!
! サーバ (LACP)
interface Port-channel10
 switchport mode trunk
 spanning-tree portfast trunk
 spanning-tree bpduguard enable
```

> **設計**: L3の束でOSPFコストを固定する理由: 固定しないと、1本切れて帯域が半分になった瞬間にコストが倍になり、経路が別の道へ移る。移したいのか、残したいのかを決めて設定する

**※ 用語**: EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド8: 複数筐体への束: スタック・SVL・vPC・ESI

**要旨**: リンク断だけでなく、装置1台の故障・更新にも耐える構成

【構成図】
- 箱: SW1、SW2、アクセスSW / サーバ
- 線: SW1 — SW2 (スタック / SVL / Peer-link)
- 線: アクセスSW / サーバ — SW1 (Po1)
- 線: アクセスSW / サーバ — SW2 (Po1)

| 方式 | 対象 | 制御 | 特徴 |
| --- | --- | --- | --- |
| スタック | Catalyst 9200/9300 | 1つ | 設定1台分。更新の影響は全体 |
| StackWise Virtual | 9400/9500/9600 | 1つ | 2台。MEC |
| vPC | Nexus | **2つ独立** | 装置ごとに更新可能。整合性チェックあり |
| ESIマルチホーム | EVPN | 独立 | 標準規格。3台以上も可能 |

- **下位から見ると普通のLACP**: 相手が2台であることを意識しない。サーバやFWの設定は単体と同じ
- **片側接続を避ける**: 片方のSWだけにつないだ機器は、そのSWの故障で切れる

- **分断時の動作**: スタック/SVLは旧Active側がポートを閉じる。vPCは副側がvPCのポートを閉じる。いずれも残った側に束が残る
- **Peer-link / SVLの帯域**: 片系障害時に流れる量で決める

**※ 用語**: マルチホーム = 2つ以上の回線や機器に、同時につなぐこと / EVPN = MACやIPの場所を、BGPで教え合う仕組み / SVL = 2台のCatalystを、1台に見せる機能 / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド9: サーバ・FW・無線との接続で起きる不一致

**要旨**: 「スイッチ同士は問題ないのに、相手がサーバだと不安定」の典型

| 相手 | 相手側の設定 | スイッチ側 | よくある誤り |
| --- | --- | --- | --- |
| Linux | bonding mode 4 (802.3ad) | LACP active | mode 0/2でスイッチが束ねない → MACFLAP |
| Linux (冗長だけ) | mode 1 (active-backup) | **束ねない** | EtherChannelにすると半分が破棄 |
| Windows | LBFO/SET。SETは**スイッチ非依存** | 束ねない | LACPを設定してしまう |
| ESXi 標準スイッチ | IPハッシュ | **on**(静的) | LACPは分散スイッチのみ |
| FW (HA構成) | 各機が自分の束を持つ | **装置ごとに別のPo** | 2台のFWを1つのPoにまとめる |
| ストレージ (iSCSI) | MPIO | 束ねない | 束ねると経路の冗長が働かない |
| 無線LAN制御装置 | LAG | on または LACP | 版数で対応方式が異なる |

> **注意**: Active/StandbyのFW 2台は、同期していても別の装置。スイッチ側はFW-1用のPo11、FW-2用のPo12のように分ける。1つにまとめると、待機側へ流れた通信が消える

**※ 用語**: HA = 2台で組み、片方が壊れても続ける構成 / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド10: 障害時の動き: 縮退したまま気付かない問題

**要旨**: 2本のうち1本が切れても通信は続く。だから監視で「本数」を見る

【流れ図】
1. **1本断**: 残りへ数百msで再分散
2. **縮退運転**: 帯域は半分。利用者は気付かない
3. **ピーク時**: 残り1本があふれ、遅延・破棄 (強調)
4. **もう1本断**: 全断 (強調)

| 設計項目 | 内容 |
| --- | --- |
| 収容 | 1本断でピークを収容できるか。2本構成なら平常の利用率は合計の40〜50%まで |
| min-links | 指定本数を下回ったら束ごと落とし、別経路へ迂回させる |
| 監視 | Po の状態ではなく**メンバーの数**を監視。LACPの状態変化をTrapで |
| コスト連動 | 帯域低下で経路を変えるか、固定するか |
| 配線 | 2本を別モジュール・別管路・別パッチ盤に |

```text
interface Port-channel1
 port-channel min-links 2
!
# show etherchannel 1 detail
# show lacp counters
# show logging | i EC-5|LACP
!  %EC-5-UNBUNDLE
!  %EC-5-CANNOT_BUNDLE2
```

**※ 用語**: EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド11: 無停止での追加・変更・移行の手順

**要旨**: 束の本数変更は1本ずつなら無停止。onからLACPへの変更は断を伴う

| 作業 | 手順 | 断 |
| --- | --- | --- |
| 1本追加 | ①新ポートをshutdownのまま両端で設定 ②配線 ③両端no shut ④(P)を確認 | なし |
| 1本撤去 | ①片側shutdown ②残りで正常確認 ③設定削除 ④抜線 | 数百ms |
| 許可VLANの追加 | Port-channelで allowed vlan **add**。上位から順に | なし |
| on → LACP | ①片側を全shutdown ②両端の設定変更 ③no shut | 数秒〜数十秒 |
| 1G → 10Gへ更新 | 新しい束を別番号で作り、STPまたはコストで切替 | 1秒前後 |
| 装置交換 | 束の片側を1台ずつ。min-linksに注意 | 数百ms |

- **作業前の確認**: 今どちらのリンクに通信が乗っているか、残る側の余裕、相手側の本数設定
- **誤配線の検出**: LACPなら別の装置につながったリンクは束に入らない。onでは入ってしまいループになる
- **遠隔作業**: 自分の接続がその束を通っている場合、reload in または configure revert timer を仕掛ける

**※ 用語**: EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド12: 切り分け: 束にならない・片寄る・一部だけ不通

**要旨**: summaryの記号 → 相手の情報 → 設定比較 の順

【流れ図】
1. **1 記号を見る**: P / I / s / D / H
2. **2 相手の情報**: show lacp neighbor に同じ装置IDが出るか (強調)
3. **3 設定比較**: メンバー間、両端間
4. **4 物理**: 速度、CRC、光レベル
5. **5 分散**: メンバー別の利用率

| 症状 | 原因 | 対処 |
| --- | --- | --- |
| (I)で独立 | 相手からLACPDUが来ない | 相手のモード、passive同士、途中のL2機器 |
| (s)で停止 | 設定の不一致 | 速度、VLAN、MTUを比較 |
| 半分の通信だけ失敗 | 片側がon、片側が未設定 | 両端をLACPに統一 |
| MACFLAPが出る | 相手が束ねていない | サーバ側のチーミング方式 |
| 特定の組だけ遅い | 1本のエラー、ハッシュの偏り | メンバーごとのCRC、test etherchannel |
| err-disable (channel-misconfig) | STPが不一致を検出 | 配線と両端の設定を確認後に復旧 |
| 1本だけ使われない | (H)待機、枠の偏り | 優先度、本数 |

**※ 用語**: CRC / FCS = 壊れていないかを確かめる検査の値 / MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド13: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 方式 | LACP / on | LACP active、fast |
| 本数 | 必要帯域、1本断時 | 2本、平常50%以下 |
| 配置 | 筐体・モジュール・管路 | 別メンバー、別管路 |
| ハッシュ | 全台の方式 | IP+ポート |
| L3 | コスト固定、BFD | cost 100固定 |
| 相手 | サーバ・FWの方式表 | SETは束ねない |
| 監視 | メンバー数 | 縮退で警告 |

**参考規格・資料**

- **IEEE 802.1AX-2020**: リンク集約(LACP)
- **Cisco**: EtherChannel設定ガイド(Catalyst 9000)
- **Cisco**: vPC設計ガイド(Nexus)
- **Linux kernel**: bondingの文書
- **RFC 7130**: LAG上のBFD

**※ 用語**: BFD = 短い間隔で合図を送り、相手の故障を1秒前後で見つける / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束
