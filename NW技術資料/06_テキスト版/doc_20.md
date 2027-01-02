# 資料20 ACL・フィルタリング

書式・適用方向・設計手順・TCAM・VACL/SGT・IPv6・運用と棚卸し

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 12枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: ACLは「状態を持たない高速なフィルタ」。FWと役割を分け、許可リスト方式で設計する

- **上から順に評価**: 最初に一致した行で決まる。最後は暗黙の全拒否
- **方向は装置から見る**: inは装置に入る、outは装置から出る
- **送信元の近くで止める**: 拡張ACLは発生源の近く、標準ACLは宛先の近く
- **戻りも書く**: 状態を持たないため、往復の両方が必要
- **資源を使う**: 行数×適用数がTCAMを消費する
- **書いたら測る**: ヒット数を見て、使われない行を削る

**※ 用語**: TCAM = ACLや経路を高速に調べる、機器の中の専用メモリ。容量に限りがある

## スライド3: フィルタの種類と置き場所: ACLだけで全部やらない

**要旨**: 端末に近い場所ほど数が多く、FWに近いほど細かく検査できる

【構成図】
- 箱: 端末、アクセスSW PACL / 802.1X / SGT、DIST SVI RACL、FW ステートフル、サーバ ホストFW
- 線: 端末 — アクセスSW PACL / 802.1X / SGT
- 線: アクセスSW PACL / 802.1X / SGT — DIST SVI RACL
- 線: DIST SVI RACL — FW ステートフル
- 線: FW ステートフル — サーバ ホストFW

| 種類 | 適用箇所 | 見る情報 | 特徴 |
| --- | --- | --- | --- |
| PACL | L2ポート (in) | L2〜L4 | 同一VLAN内の通信も制御できる |
| VACL | VLAN全体 | L2〜L4 | VLAN内・VLAN間の両方に効く |
| RACL | SVI、L3 IF | L3〜L4 | VLANを越える通信。最も一般的 |
| SGACL (TrustSec) | 出口の装置 | SGT(役割の札) | IPに依存しない。人・端末の種別で制御 |
| VTYのaccess-class | 管理接続 | 送信元IP | SSHの接続元制限 |
| CoPP | 制御部 | L3〜L4 | 装置自身を守る(流量制限) |
| ステートフルFW | ゾーン間 | L3〜L7 | 戻りを自動許可、アプリ識別 |

**※ 用語**: ステートフル = 行きの通信を覚え、その返事だけを自動で通す / CoPP = 機器自身のCPUに届く通信の量を、制限する機能 / SGT = 利用者や端末に付ける、グループの札 / SVI = VLANに付ける仮想のIF。interface Vlan10 のこと / 802.1X = つなぐ前に、人や端末を確かめる仕組み

## スライド4: 書式の基本: 標準・拡張・名前付き

**要旨**: 新規は「名前付き拡張ACL」に統一する。番号付きは行単位の編集がしにくい

```text
ip access-list extended V160-IOT-IN
 remark -- 10: DNS/NTP --
 10 permit udp 10.20.160.0 0.0.0.255 host 10.1.1.53 eq domain
 20 permit udp 10.20.160.0 0.0.0.255 host 10.1.1.123 eq ntp
 remark -- 20: IoT server --
 30 permit tcp 10.20.160.0 0.0.0.255 host 10.2.60.10 eq 8883
 remark -- DHCP --
 40 permit udp any eq bootpc any eq bootps
 remark -- deny others --
 100 deny ip any any log-input
!
interface Vlan160
 ip access-group V160-IOT-IN in
!
! 行の挿入・削除・番号の振り直し
ip access-list extended V160-IOT-IN
 no 20
 25 permit udp 10.20.160.0 0.0.0.255 host 10.1.1.124 eq ntp
ip access-list resequence V160-IOT-IN 10 10
```

| 要素 | 書き方 |
| --- | --- |
| ワイルドカード | 0=一致必須、1=無視。/24は0.0.0.255 |
| host / any | 1台 / すべて |
| ポート | eq、neq、gt、lt、range |
| established | ACK/RSTのあるTCPのみ |
| icmp | 種別名またはtype code |
| 標準ACL | 送信元だけ。SNMP・VTY・NAT用 |
| log-input | 受信IFとMACも記録 |

**※ 用語**: established = TCPの「返事らしい」パケット (ACKかRST付き) だけに当てはまる条件 / ワイルドカード = マスクの0と1を逆にしたもの。ACLやOSPFで使う

## スライド5: 適用方向と戻り通信: 4つの適用点で考える

**要旨**: VLAN120の端末からサーバVLAN210へのアクセスを例に

【構成図】
- 箱: 端末 VLAN120、SVI120、SVI210、サーバ VLAN210
- 線: 端末 VLAN120 → SVI120 (① 120 in)
- 線: SVI120 — SVI210
- 線: SVI210 → サーバ VLAN210 (② 210 out)

| 適用点 | 行き(端末→SV) | 戻り(SV→端末) | 使い方 |
| --- | --- | --- | --- |
| ① SVI120 in | ここで判定 | — | **推奨。発生源の近くで止める** |
| ② SVI210 out | ここで判定 | — | サーバ側でまとめて守る |
| ③ SVI210 in | — | ここで判定 | サーバから始まる通信を制限 |
| ④ SVI120 out | — | ここで判定 | 端末への不要な着信を止める |

- **戻りの許可**: ③にACLを入れるなら、応答用に permit tcp … established が必要。UDPには使えず、送信元ポートで許可する
- **establishedの限界**: フラグを見るだけで、本物の応答かは確認しない。攻撃者は偽装できる
- **厳密にするなら**: 状態を見るFWを通すか、ゾーンベースFWを使う
- **同一VLAN内**: RACLは効かない。PACL、プライベートVLAN、SGTで制御

**※ 用語**: established = TCPの「返事らしい」パケット (ACKかRST付き) だけに当てはまる条件 / SGT = 利用者や端末に付ける、グループの札 / SVI = VLANに付ける仮想のIF。interface Vlan10 のこと

## スライド6: 設計手順: 通信要件表からACLを組み立てる

**要旨**: 既存環境に後から入れるときは「記録だけ → 絞り込み → 拒否」の3段階で進める

【流れ図】
1. **1 要件表**: 送信元・宛先・ポート・方向
2. **2 集約**: 同じ条件をサブネットで束ねる
3. **3 仮適用**: 末尾を permit ip any any log にして記録 (強調)
4. **4 分析**: 想定外の通信を1〜4週間収集
5. **5 切替**: 末尾を deny に変更。時間帯を選ぶ
6. **6 棚卸し**: ヒット数0の行を確認し削除

| 並べ方の原則 | 理由 |
| --- | --- |
| 共通サービス(DNS、DHCP、NTP、認証)を先頭 | 全端末が使う。漏れると全体停止 |
| 具体的な拒否を、広い許可の前に | 順序が逆だと拒否が効かない |
| 末尾に明示的な deny any log | 拒否の件数を見えるようにする |

- **忘れやすい通信**: DHCP、HSRP/VRRP、OSPF、BFD、ARP以外の制御、無線の制御トンネル、監視・バックアップ・ウイルス対策の更新
- **ICMP**: 宛先到達不能・TTL超過・要フラグメントを許可
- **承認**: 要件表に申請者と期限を残す

**※ 用語**: BFD = 短い間隔で合図を送り、相手の故障を1秒前後で見つける / TTL = ルータを通るたびに1減る数。0で捨てられる / VRRP = HSRPと同じ役目の、標準の方式 / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式

## スライド7: オブジェクトグループと時間条件: 行数を減らし変更を1か所に

**要旨**: ただし内部では展開されるため、TCAMの消費は減らない

```text
object-group network ERP-SV
 host 10.2.10.11
 host 10.2.10.12
 10.2.11.0 255.255.255.0
object-group service ERP-SVC
 tcp eq 443
 tcp range 8080 8090
!
time-range MAINT
 periodic weekdays 20:00 to 23:00
!
ip access-list extended V120-IN
 10 permit object-group ERP-SVC
     10.20.120.0 0.0.0.255
     object-group ERP-SV
 20 permit tcp host 10.20.120.99 host 10.2.10.11
     eq 22 time-range MAINT
```

- **展開の計算**: サービス2種 × サーバ3件 × 送信元1件 = 6行相当。rangeはさらに複数行に分かれる(L4演算子の上限にも注意)
- **範囲の分割**: 8080〜8090 は 8080〜8087、8088〜8089、8090 の3つに割れる。連続した2のべき乗範囲にそろえると節約できる
- **時間条件**: 装置の時刻が正確であることが前提。NTPとタイムゾーンを確認
- **テンプレート化**: VLAN種別ごとの標準ACLを作り、差分だけを変数にする

> **補足**: ダウンロードACL(dACL): 802.1Xの認証結果に応じてISE/RADIUSから端末ごとのACLを配る方式。VLANを増やさずに人・端末単位の制御ができる

**※ 用語**: オブジェクトグループ = IPやポートに名前を付けて、まとめて扱う書き方 / RADIUS = 認証サーバに問い合わせる約束 / TCAM = ACLや経路を高速に調べる、機器の中の専用メモリ。容量に限りがある / 802.1X = つなぐ前に、人や端末を確かめる仕組み

## スライド8: TCAMと性能: 行数の上限を超えると何が起きるか

**要旨**: 多くのCatalystでは、入らないACLはそのIFで全破棄になるかCPU処理になる

| 消費を増やす要因 | 影響 |
| --- | --- |
| 適用IFの数 | 同じACLでも方向やASICごとに複製されることがある |
| range、neq、gt | 複数行に展開 |
| オブジェクトの掛け算 | 送信元×宛先×サービス |
| IPv6 | IPv4の約2倍以上 |
| logとカウンタ | CPU処理、または標本化 |

```text
# show platform hardware fed switch
    active fwd-asic resource tcam
    utilization
# show platform software fed switch
    active acl counters hardware
# show ip access-lists V160-IOT-IN
# show ip interface Vlan160
```

- **投入前の試算**: 検証機に適用し、使用率の増分を測る。本番は80%を超えない
- **集約**: サブネット割当が連続していれば、送信元1行で書ける。アドレス設計の良し悪しがACL行数に出る

- **変更時の瞬断**: 大きなACLの差し替え中に一時的に許可または拒否の状態になる機種がある。別名のACLを作り、IFの適用だけを切り替える
- **カウンタの見方**: ハードウェア処理の分が表示に反映されない機種がある。show platform側で確認

**※ 用語**: TCAM = ACLや経路を高速に調べる、機器の中の専用メモリ。容量に限りがある

## スライド9: 同一VLAN内の制御: プライベートVLAN・PACL・SGT

**要旨**: 感染端末が隣の端末へ広がる「横移動」はRACLでは止まらない

| 手段 | 仕組み | 長所 | 短所 |
| --- | --- | --- | --- |
| 保護ポート (protected) | 同一SW内の端末間を遮断 | 1行で設定 | SWをまたぐと効かない |
| プライベートVLAN | 隔離・共同体・共用の3種に分ける | SWをまたげる | 設計が複雑、対応機種 |
| PACL | ポート単位のACL | 柔軟 | 台数分のTCAM |
| 無線の端末間遮断 | AP/制御装置で遮断 | 来訪者網の標準 | 有線には効かない |
| **SGT / SGACL** | 認証時に役割の札を付け、出口で判定 | IPやVLANに依存しない | ISE、対応機種、伝搬設計 |

```text
! SGACLの例 (役割の行列で管理)
cts role-based access-list IOT-TO-PC
 deny ip
cts role-based permissions
  from 60 to 10 IOT-TO-PC
cts role-based enforcement
cts role-based enforcement
  vlan-list 120,160
```

- **札の伝搬**: インライン(フレームに付加)か、SXP(TCPで対応表を配布)。非対応の機器を挟む区間はSXP
- **行列で考える**: 送信元の役割×宛先の役割の表を作り、既定を拒否か許可かで決める。最初は監視モードで開始
- **影響の例外**: IP電話の相互通話、画面共有、プリンタ直接印刷は端末間通信。事前に洗い出す

**※ 用語**: TCAM = ACLや経路を高速に調べる、機器の中の専用メモリ。容量に限りがある / SGT = 利用者や端末に付ける、グループの札

## スライド10: IPv6と管理接続のフィルタ

**要旨**: IPv4だけ守っても、IPv6で素通りしていれば意味がない

```text
ipv6 access-list V160-IOT-IN6
 permit icmp any any nd-ns
 permit icmp any any nd-na
 permit icmp any any router-solicitation
 permit udp fe80::/10 any eq 547
 permit tcp 2001:db8:20:160::/64
     host 2001:db8:2:60::10 eq 8883
 deny ipv6 any any log-input
interface Vlan160
 ipv6 traffic-filter V160-IOT-IN6 in
!
ip access-list standard MGMT-SRC
 permit 10.254.0.0 0.0.0.255
line vty 0 15
 access-class MGMT-SRC in vrf-also
 transport input ssh
```

- **近隣探索の許可**: IPv6 ACLの末尾には暗黙の「NS/NAを許可」があるが、明示的な deny any any を書くとこれも拒否される。先に許可を書く
- **適用コマンドの違い**: ip access-group ではなく ipv6 traffic-filter
- **VTY**: 標準ACLで接続元を限定し、SSHのみ許可。16本すべてに適用する
- **管理面の一括制限**: SNMP、NTP、HTTP/HTTPS(RESTCONF)にも、それぞれACLを付ける
- **境界の基本ルール**: 送信元の詐称防止、特殊用途アドレスの遮断、自社IPを名乗る外部からの通信の遮断

**※ 用語**: NDP = IPv6での、ARPの代わりの仕組み / RESTCONF = Webと同じ方法で使う、機械用の窓口

## スライド11: 運用と切り分け: 変更で止めないための手順

**要旨**: ACLの変更は「全断」を起こせる作業。戻し方を先に用意する

【流れ図】
1. **1 現状保存**: show run、カウンタを控える
2. **2 自動復旧を仕掛ける**: configure terminal revert timer 5 (強調)
3. **3 適用**: 別名ACLを作りIFで切替
4. **4 確認**: 許可・拒否の両方を試験
5. **5 確定**: configure confirm
6. **6 監視**: 拒否ログを1日確認

| 症状 | 原因の候補 | 確認 |
| --- | --- | --- |
| 適用直後に全断 | 暗黙の拒否、DHCP/HSRPの漏れ | 末尾のdenyカウンタ |
| 行きは通るが応答がない | 戻り側のACL | ③④の位置のACL |
| 許可したのに拒否 | 前の行に広い拒否、送信元と宛先が逆 | 行番号順にカウンタ |
| 何も拒否されない | 適用漏れ、方向が逆、同一VLAN内 | show ip interface |
| 特定アプリだけ不通 | 動的ポート、別IPへの通信 | 拒否ログ、キャプチャ |

- **棚卸し**: 半年ごとにカウンタを消去し、3か月後に0の行を抽出。年次処理の通信は申請者に確認
- **差分管理**: Git等で履歴を残し、誰がいつ何のために変えたかを追えるようにする
- **ログの量**: 拒否ログは集中管理し、上位の送信元を週次で見る

**※ 用語**: HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式

## スライド12: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 役割分担 | ACL / FW / SGT | VLAN間はACL、ゾーン間はFW |
| 方式 | 許可リスト / 拒否リスト | サーバ・IoTは許可リスト |
| 適用点 | 発生源に近いin | SVI in を標準 |
| 共通許可 | 基盤サービスの一覧 | DNS/DHCP/NTP/AD/監視 |
| 資源 | TCAMの試算 | 80%以内 |
| IPv6 | 同等のルール | ND許可を先頭に |
| 棚卸し | 周期、削除基準 | 半年、ヒット0を確認 |

**参考規格・資料**

- **Cisco**: IP Access Lists設定ガイド
- **Cisco**: TrustSec設定ガイド
- **RFC 2827 / 3704**: 送信元詐称の防止
- **RFC 4890**: ICMPv6フィルタ
- **NIST SP 800-41**: FWとポリシーの指針

**※ 用語**: TCAM = ACLや経路を高速に調べる、機器の中の専用メモリ。容量に限りがある / SGT = 利用者や端末に付ける、グループの札 / SVI = VLANに付ける仮想のIF。interface Vlan10 のこと
