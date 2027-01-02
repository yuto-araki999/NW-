# 資料22 LANの保護機能

BPDU Guard・ポートセキュリティ・DHCP Snooping/DAI/IPSG・ストーム制御・UDLD・err-disable・端末間遮断

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 16枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: LANの内側は「信用された場所」ではない。誤接続・詐称・ループを、端末がつながるポートで止める

- **守る場所はアクセスポート**: 端末がつながる口で止めれば、被害が1ポートで済む
- **機能は組み合わせて使う**: 1つの機能では、1種類の問題しか防げない
- **土台はDHCP Snooping**: 作られた対応表を、DAIとIPSGが使う
- **まず記録、次に遮断**: いきなり止めると固定IPの機器が全滅する
- **止まった後を決める**: 自動復旧の時間と、担当者への通知
- **上位ポートは信頼設定**: 信頼の付け忘れが、全断の一番の原因

**※ 用語**: スヌーピング = スイッチが通信をのぞいて、必要な口を覚えること / DAI = うそのARPを、スイッチが見つけて捨てる機能 / IPS = 攻撃の型に合う通信を、見つけて止める機能

## スライド3: 脅威と機能の対応: 何が何を止めるか

**要旨**: ばらばらに覚えると抜けが出る。症状から逆に引ける表にしておく

| 起きること | きっかけ | 止める機能 | 止めないと |
| --- | --- | --- | --- |
| ループ | ハブの両端を接続、配線ミス | BPDU Guard、ストーム制御 | フロア全体・拠点全体が停止 |
| STPのルート奪取 | 持ち込みスイッチ | BPDU Guard、Root Guard | 通信経路が変わり低速化 |
| 不正なDHCP | 持ち込みルータ | DHCP Snooping | 一部の人だけつながらない |
| ARPの詐称 | 攻撃ツール、IP重複 | DAI | 盗み見、GWへの通信断 |
| IPの詐称 | 固定IPの勝手な設定 | IP Source Guard | 追跡できない通信、重複 |
| MAC表あふれ | 攻撃ツール | ポートセキュリティ | 全ポートに通信が漏れる |
| 持ち込み端末 | 空きポートへの接続 | 802.1X、空きポート停止 | 社内への侵入 |
| 片方向の断 | 光の片芯断、変換器の故障 | UDLD、LACP fast | STPの誤動作によるループ |
| 不正なIPv6ルータ | 設定ミス、攻撃 | RA Guard | IPv6側の経路を奪われる |

**※ 用語**: RA Guard = 偽のIPv6ルータの知らせを、スイッチで止める機能 / ストーム制御 = 全員宛の通信が増えすぎたら、止める機能 / BPDU Guard = 端末の口にスイッチがつながれたら、口を止める機能 / UDLD = 片方向だけ切れた光の線を、見つける機能 / 802.1X = つなぐ前に、人や端末を確かめる仕組み / スヌーピング = スイッチが通信をのぞいて、必要な口を覚えること / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束 / DAI = うそのARPを、スイッチが見つけて捨てる機能

## スライド4: 導入の順番: 影響の小さいものから

**要旨**: 1〜3は少しの確認で始められる。4以降は端末の調査が先

【流れ図】
1. **1 BPDU Guard**: + PortFast。すぐ入れてよい
2. **2 ストーム制御**: 平常値を測って決める
3. **3 DHCP Snooping**: 上位の信頼設定を先に
4. **4 DAI**: 固定IP機器の一覧が必要 (強調)
5. **5 IPSG**: DAIが安定してから (強調)
6. **6 802.1X**: ISE等と一緒に設計

| 機能 | 事前調査 | 誤って止まる例 |
| --- | --- | --- |
| BPDU Guard | 端末ポートにスイッチがないか | 会議室の小型スイッチ (STP対応品) |
| ストーム制御 | ブロードキャストの平常値と最大値 | 映像配信、PC展開のマルチキャスト |
| DHCP Snooping | DHCPサーバのある方向、Option 82 | 上位ポートの信頼忘れで全員IP取得不可 |
| DAI | 固定IPの機器とMAC | 複合機、カメラ、サーバ、GWのSVI |
| IPSG | 同上 + 仮想化ホスト | 1ポートに複数IPのある機器 |
| 802.1X | 認証できない端末 | PXE起動、古いIoT機器 |

> **設計**: アクセス層の入れ替えや改装のタイミングで、新しい標準設定として入れると、既存ポートを1つずつ直すより早くて安全

**※ 用語**: SVI = VLANに付ける仮想のIF。interface Vlan10 のこと / スヌーピング = スイッチが通信をのぞいて、必要な口を覚えること / DAI = うそのARPを、スイッチが見つけて捨てる機能 / ストーム制御 = 全員宛の通信が増えすぎたら、止める機能 / BPDU Guard = 端末の口にスイッチがつながれたら、口を止める機能 / IPS = 攻撃の型に合う通信を、見つけて止める機能 / 802.1X = つなぐ前に、人や端末を確かめる仕組み

## スライド5: 標準設定のひな形: 端末ポートと上位ポート

**要旨**: これをテンプレート化し、全アクセススイッチで同じ形にする

**端末ポート・空きポート**

```text
interface range Gi1/0/1 - 44
 switchport mode access
 switchport access vlan 120
 switchport voice vlan 130
 switchport nonegotiate
 spanning-tree portfast
 spanning-tree bpduguard enable
 storm-control broadcast level pps 1k
 storm-control action trap
 ip dhcp snooping limit rate 20
 ip arp inspection limit rate 30
!
interface range Gi1/0/45 - 48
 description UNUSED
 switchport access vlan 999
 shutdown
```

**全体・上位ポート**

```text
ip dhcp snooping
ip dhcp snooping vlan 120,130
no ip dhcp snooping information option
ip dhcp snooping database
    flash:dhcp-snoop.db
ip arp inspection vlan 120
ip arp inspection validate src-mac ip
!
interface Port-channel1
 description UPLINK to DIST
 switchport mode trunk
 ip dhcp snooping trust
 ip arp inspection trust
!
interface range Te1/1/1 - 2
 udld port aggressive
!
errdisable recovery cause bpduguard
errdisable recovery interval 300
```

- **CDPは残している**: IP電話の音声VLAN通知に使うため。PCだけのポートは no cdp enable を加える

- **UDLDは物理ポートに**: Port-channelのメンバー側に入れる。表示は show udld neighbors

**※ 用語**: スヌーピング = スイッチが通信をのぞいて、必要な口を覚えること / ストーム制御 = 全員宛の通信が増えすぎたら、止める機能 / UDLD = 片方向だけ切れた光の線を、見つける機能

## スライド6: ポートセキュリティ: MACの数を制限する

**要旨**: 持ち込みハブとMAC表あふれへの対策。802.1Xを使うポートでは併用しない

```text
interface Gi1/0/10
 switchport mode access
 switchport port-security
 switchport port-security maximum 3
 switchport port-security violation
    restrict
 switchport port-security aging time 10
 switchport port-security aging type
    inactivity
!
# show port-security
# show port-security interface Gi1/0/10
# show port-security address
```

| 違反時の動作 | 通信 | 記録 | 使い分け |
| --- | --- | --- | --- |
| protect | 超過分だけ破棄 | なし | 使わない (気付けない) |
| **restrict** | 超過分だけ破棄 | ログ・カウンタ | 通常のオフィス |
| shutdown (既定) | ポート停止 | ログ・Trap | サーバ室、制御系 |

- **最大数の決め方**: PCだけなら1〜2。IP電話経由は3 (電話がデータVLANと音声VLANの両方で学習されるため)
- **仮想化PC**: 1台で複数のMACを持つ。開発者のポートは数を増やすか対象外にする

- **sticky は慎重に**: 学習したMACを設定に書き込む。端末の交換や席替えのたびに削除作業が発生する
- **MACは偽装できる**: 認証の代わりにはならない。本人確認が必要なら802.1Xを使う

**※ 用語**: 802.1X = つなぐ前に、人や端末を確かめる仕組み

## スライド7: DHCP Snooping・DAI・IPSG: 1つの表を3つで使う

**要旨**: DHCPのやり取りから作った「IP・MAC・ポート」の表が、詐称を見抜く基準になる

【構成図】
- 箱: DHCPの やり取り、対応表 (binding) IP・MAC・ポート、DAI: ARPを照合、IPSG: IP通信を照合、固定の登録 (手動)
- 線: DHCPの やり取り → 対応表 (binding) IP・MAC・ポート (記録)
- 線: 対応表 (binding) IP・MAC・ポート → DAI: ARPを照合
- 線: 対応表 (binding) IP・MAC・ポート → IPSG: IP通信を照合
- 線: 固定の登録 (手動) → 対応表 (binding) IP・MAC・ポート

| 機能 | 調べる対象 | 表にないとき |
| --- | --- | --- |
| DHCP Snooping | DHCPサーバの応答 | 信頼しないポートの応答を破棄 |
| DAI | ARPのIPとMAC | ARPを破棄 → **通信できない** |
| IPSG | IPパケットの送信元 | ASICで破棄。CPU負荷は低い |

- **有効にした直後の表は空**: 既に使っている端末は、次のDHCP更新まで表に載らない。Snoopingを先に入れ、**リース期間以上待ってから**DAIを有効にする
- **表の保存**: 再起動で消える。flashか外部に保存しないと、再起動後にDAIが全端末を止める

- **制限値**: DAIは信頼しないポートで毎秒15個が既定。超えるとerr-disable。PCの探索ソフトでも届くため30程度に
- **信頼の設定**: スイッチ間のポートは trust。GWのSVIがある側も必ず trust

**※ 用語**: スヌーピング = スイッチが通信をのぞいて、必要な口を覚えること / DAI = うそのARPを、スイッチが見つけて捨てる機能 / SVI = VLANに付ける仮想のIF。interface Vlan10 のこと / IPS = 攻撃の型に合う通信を、見つけて止める機能

## スライド8: 固定IPの機器をどう扱うか

**要旨**: DAI・IPSGの導入が止まる一番の理由。方式を1つに決めて台帳で管理する

| 方法 | 手間 | 向く機器 |
| --- | --- | --- |
| **DHCP予約に変える** | 最初だけ | 複合機、カメラ、会議室機器。最も勧められる |
| ARP ACLで登録 | 機器ごと | サーバ、GW、制御機器 |
| 固定の対応表を登録 | 機器ごと + ポート | IPSGも使うポート |
| VLANを分けてDAI対象外 | 設計時だけ | サーバVLAN、設備VLAN |
| ポートを信頼する | 簡単 | 最後の手段。保護がなくなる |

```text
! ARP ACL: DAIの例外
arp access-list ARP-STATIC
 permit ip host 10.20.120.20
    mac host 0011.2233.4455
ip arp inspection filter ARP-STATIC
    vlan 120
!
! 固定の対応表: DAIとIPSGの両方に効く
ip source binding 0011.2233.4455
    vlan 120 10.20.120.20
    interface Gi1/0/20
!
! IPSGの有効化
interface Gi1/0/20
 ip verify source
```

【流れ図】
1. **1 洗い出し**: ARP表とリース一覧の差を探す
2. **2 確認**: 管理部門と機器を特定
3. **3 移行**: DHCP予約へ。無理なものだけ登録 (強調)
4. **4 観察**: DAIの破棄ログを2週間見る
5. **5 有効化**: フロアごとに

**※ 用語**: DAI = うそのARPを、スイッチが見つけて捨てる機能 / IPS = 攻撃の型に合う通信を、見つけて止める機能

## スライド9: ストーム制御: 平常値を測って上限を決める

**要旨**: ループは数秒でLANを埋める。BPDUを出さない機器のループは、これでしか止まらない

| 計算の例 (1Gbpsポート) | 値 |
| --- | --- |
| 最小フレームの線上の長さ | 64 + 20 = 84バイト = 672ビット |
| 1Gbpsでの最大個数 | 10億 ÷ 672 = **約149万個/秒** |
| 帯域の1%で制限 | 10Mbps = 約14,900個/秒 |
| 1,000個/秒で制限 | 帯域では約0.07% |
| 端末1台の平常値 | 数個〜数十個/秒 |

| 対象 | 上限の例 | 動作 |
| --- | --- | --- |
| ブロードキャスト (端末) | 1,000 pps | trap → 安定後に shutdown |
| マルチキャスト (端末) | 2,000 pps。映像利用時は除外 | trap |
| 上位ポート | 平常の最大値の5〜10倍 | **trapのみ** |
| サーバポート | 個別に測定 | trap |

```text
interface range Gi1/0/1 - 44
 storm-control broadcast level pps 1k 500
 storm-control multicast level pps 2k 1k
 storm-control action trap
!
# show storm-control broadcast
# show interfaces counters broadcast
# show controllers utilization
```

- **割合よりpps**: %指定は小さなフレームのループに甘い。CPUに効くのは個数なのでppsで決める
- **上位は止めない**: shutdownにすると、下のループ1つで建物全体が切り離される
- **2つの値**: 1k 500 は「1,000で制限を始め、500を下回ったら解除」

**※ 用語**: ストーム制御 = 全員宛の通信が増えすぎたら、止める機能

## スライド10: UDLDと片方向の断: 光ファイバー特有の故障

**要旨**: 送信は届くが受信できない。リンクは上がったままなので、STPが誤って道を開ける

【構成図】
- 箱: SW-A、SW-B、送信は届く、受信が切れている
- 線: SW-A — 送信は届く
- 線: 送信は届く → SW-B
- 線: SW-B — 受信が切れている
- 線: 受信が切れている → SW-A

| 機能 | 検知方法 | 時間の目安 | 使う場所 |
| --- | --- | --- | --- |
| UDLD aggressive | 自分のIDが返るか | 数十秒 (既定15秒間隔) | 光、変換器を挟む区間 |
| LACP fast | 1秒ごとの交換 | 3秒 | 束ねたリンク |
| BFD | 高速な生存確認 | 1秒未満 | L3の区間 |
| Loop Guard | BPDUが途絶えたか | STPのタイマー | 冗長なL2のブロック側 |

```text
udld aggressive
udld message time 7
interface Te1/1/1
 udld port aggressive
!
# show udld neighbors
# show udld Te1/1/1
# show interfaces transceiver detail
```

- **両端に設定**: 片側だけでは働かない。相手がCisco以外ならLACPかBFDを使う
- **normalとaggressive**: normalは確実な片方向だけ止める。aggressiveは応答が途絶えた時点で止める
- **束ねた区間**: LACPで代用できる。on モードの束と単独リンクにUDLDを使う
- **globalの設定**: udld aggressive (全体) は光ポートだけが対象。銅線は個別に設定する

**※ 用語**: BFD = 短い間隔で合図を送り、相手の故障を1秒前後で見つける / UDLD = 片方向だけ切れた光の線を、見つける機能 / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド11: err-disable: 止まった後の決まりを作る

**要旨**: 保護機能が働くと、ポートはこの状態になる。原因を直さずに開けると繰り返す

| 理由 | 意味 | 自動復旧 | 最初に見ること |
| --- | --- | --- | --- |
| bpduguard | スイッチが接続された | ○ (5分) | 持ち込みハブ、会議室 |
| storm-control | ループ・大量通信 | ○ (5分) | 同じ時刻の他ポート |
| psecure-violation | MACが上限を超えた | ○ | ハブ、仮想PC |
| arp-inspection | ARPの制限値超過 | ○ | 探索ソフト、マルウェア |
| dhcp-rate-limit | DHCPの制限値超過 | ○ | 起動の繰り返し |
| udld | 片方向の断 | **×** | 光レベル、変換器、芯線 |
| channel-misconfig | 束の設定不一致 | **×** | 両端の設定 |
| link-flap | 短時間に何度も上下 | △ | ケーブル、モジュール |

```text
errdisable recovery cause bpduguard
errdisable recovery cause storm-control
errdisable recovery cause
    psecure-violation
errdisable recovery interval 300
!
# show interfaces status err-disabled
# show errdisable recovery
# show logging | include ERR_DISABLE
!
! 手動の復旧
(config-if)# shutdown
(config-if)# no shutdown
```

- **自動復旧の考え方**: 無人拠点では現地へ行かずに済む。一方でループが残っていると5分ごとに再発する。**3回繰り返したら人が見る**よう、監視で回数を数える
- **利用者への案内**: 「急につながらなくなった」の問い合わせで、この状態を最初に確認する手順を窓口に渡す

**※ 用語**: ストーム制御 = 全員宛の通信が増えすぎたら、止める機能

## スライド12: CDP・LLDP: 便利さと情報の見せすぎ

**要旨**: 配線の確認や電話の自動設定に役立つ一方、機種・版数・IPを相手に教えてしまう

| 観点 | CDP | LLDP |
| --- | --- | --- |
| 規格 | Cisco独自 | IEEE 802.1AB |
| 既定 (Catalyst) | 有効 | 無効 (lldp run で有効) |
| 送信間隔 / 保持 | 60秒 / 180秒 | 30秒 / 120秒 |
| 音声VLAN・給電 | 対応 | LLDP-MEDで対応 |
| 相手 | Cisco機器中心 | サーバ、他社SW、電話、AP |

| ポート | CDP | LLDP |
| --- | --- | --- |
| スイッチ間 | 有効 | 有効 |
| IP電話・AP | 機種に合わせて一方 | 同左 |
| PC | 無効 | 無効 |
| サーバ | 無効 | 受信のみでも役立つ |
| 回線・他社・来訪者 | **無効** | **無効** |

```text
lldp run
interface Gi1/0/1
 no cdp enable
 no lldp transmit
!
# show cdp neighbors detail
# show lldp neighbors detail
```

- **配線図の自動作成**: 隣接情報を毎日集め、前日との差分を見ると、無断のつなぎ替えに気付ける
- **サーバ側でも確認できる**: Linuxは lldpd、ESXiはCDP/LLDPに対応。「どのスイッチの何番か」を現地に行かずに調べられる

## スライド13: 端末同士の通信を止める: 横移動の対策

**要旨**: 1台が感染しても、同じVLANの他の端末へ広がらないようにする

【構成図】
- 箱: GW / FW、アクセスSW、PC-A、PC-B、複合機
- 線: アクセスSW — GW / FW
- 線: PC-A — アクセスSW
- 線: PC-B — アクセスSW
- 線: 複合機 — アクセスSW
- 線: PC-A — PC-B (×)
- 線: PC-B — 複合機 (×)

| 方法 | 範囲 | 手間 | 向く場所 |
| --- | --- | --- | --- |
| protected port | 同じスイッチの中だけ | 小 | 来訪者用、ホテル、小規模 |
| プライベートVLAN | スイッチをまたげる | 大 | DMZ、サーバ、集合住宅 |
| VLANを細かく分ける | VLAN間をFW・ACLで制御 | 中 | 端末の種類別 |
| SGT / dACL | 利用者・端末ごと | 大 (ISEが前提) | 大規模キャンパス |
| 端末のFW | 端末自身で拒否 | 小 (GPOで配布) | **まず最初に行う** |
| 無線のP2P遮断 | SSID単位 | 小 | 来訪者、IoT |

```text
interface range Gi1/0/1 - 44
 switchport protected
 switchport block unicast
!
# show interfaces Gi1/0/1 switchport
```

- **止めると困る通信**: 画面共有やオンライン会議の直接通信、PC間のファイル共有、複合機のスキャン保存、更新ファイルのPC間配布
- **複合機は別VLANへ**: 印刷サーバ経由に統一すると、端末間の遮断と両立しやすい

**※ 用語**: SGT = 利用者や端末に付ける、グループの札 / DMZ = 外と内の間に置く、公開サーバ用の区画

## スライド14: 監視と定期点検: 効いているかを確かめる

**要旨**: 保護機能は、設定した日ではなく「働いた日」に価値が分かる

| 見るもの | コマンド | 異常の目安 |
| --- | --- | --- |
| DAIの破棄 | show ip arp inspection statistics | 急増、特定ポートに集中 |
| DHCPの破棄 | show ip dhcp snooping statistics | 信頼しないポートからの応答 |
| 対応表の件数 | show ip dhcp snooping binding \| count | 端末数と大きくずれる |
| err-disable | show interfaces status err-disabled | 同じポートで3回以上 |
| MAC移動 | %SW_MATM-4-MACFLAP_NOTIF | ループの前兆 |
| STPの変化 | show spanning-tree detail \| include occurr | 回数の増加、発生元 |
| ストーム | %STORM_CONTROL-3-FILTERED | 時刻とポート |

(上の表の中の「\|」は、縦棒「|」1文字のこと。表の書式の都合で\が付いている)

- **年1回の実地試験**: 検証用ポートで、①ループを作る ②家庭用ルータをつなぐ ③許可しない端末をつなぐ。止まるか、通知が来るかを確認
- **設定の漏れを探す**: 全アクセスポートに bpduguard があるか、上位に trust があるかを自動で点検する
- **増設時が危ない**: 後から足したスイッチやポートに標準設定が入っていないことが多い

**※ 用語**: スヌーピング = スイッチが通信をのぞいて、必要な口を覚えること / DAI = うそのARPを、スイッチが見つけて捨てる機能

## スライド15: 切り分け: 保護機能が原因かを見分ける

**要旨**: 「設定を消したら直った」で終わらせず、どの機能がなぜ止めたかを記録する

| 症状 | 原因の候補 | 確認・対処 |
| --- | --- | --- |
| 全員がIPを取れない | 上位ポートのtrust忘れ、Option 82 | show ip dhcp snooping、no … information option |
| 固定IPの機器だけ不通 | DAI、IPSG | show ip arp inspection log、ARP ACLへ登録 |
| 再起動後に全員不通 | 対応表の消失 + DAI | database の設定、一時的にDAIを外す |
| 会議室のポートが止まる | BPDU Guard、ポートセキュリティ | err-disableの理由、持ち込み機器 |
| PC展開だけ遅い・失敗 | ストーム制御、PortFastなし | マルチキャストの上限、portfast |
| 電話だけ不通 | 音声VLAN、CDP/LLDPの停止 | show interfaces switchport、電話の表示 |
| Web会議の映像だけ悪い | 端末間の直接通信を遮断 | 中継経由になっていないか |
| 同じVLANで一部だけ通らない | protected port、P2P遮断 | 意図した動作かを確認 |

```text
# show ip dhcp snooping binding interface Gi1/0/10
# show ip arp inspection interfaces ; show ip verify source interface Gi1/0/10
# show platform hardware fed switch active fwd-asic drops exceptions     ! ASICでの破棄理由 (機種・版数で異なる)
```

**※ 用語**: スヌーピング = スイッチが通信をのぞいて、必要な口を覚えること / DAI = うそのARPを、スイッチが見つけて捨てる機能 / ストーム制御 = 全員宛の通信が増えすぎたら、止める機能 / BPDU Guard = 端末の口にスイッチがつながれたら、口を止める機能 / IPS = 攻撃の型に合う通信を、見つけて止める機能

## スライド16: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 標準設定 | 端末・上位・空きポート | ひな形3種類 |
| 対象VLAN | Snooping、DAIの範囲 | 利用者VLANすべて |
| 固定IP | 方式、台帳 | DHCP予約に統一 |
| 上限値 | ストーム、MAC数、ARP | 1,000pps / 3 / 30pps |
| 違反時 | 停止か記録か、復旧時間 | 端末は停止、5分 |
| 端末間 | 遮断の方法、例外 | 端末FW + 来訪者は遮断 |
| 点検 | 監視項目、実地試験 | 月次、年1回 |

**参考規格・資料**

- **Cisco**: Catalyst 9300 Security設定ガイド
- **Cisco**: DAIとIP Source Guardのトラブルシュート (Catalyst 9000)
- **Cisco**: SISF (端末追跡) の解説
- **IEEE 802.1AB**: LLDP
- **RFC 7039**: 送信元アドレス検証の枠組み
- **RFC 6105**: IPv6 RA Guard

**※ 用語**: スヌーピング = スイッチが通信をのぞいて、必要な口を覚えること / DAI = うそのARPを、スイッチが見つけて捨てる機能 / RA Guard = 偽のIPv6ルータの知らせを、スイッチで止める機能
