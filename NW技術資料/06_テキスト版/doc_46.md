# 資料46 VPN　IPsec・リモートアクセス

方式選定・IKEv2・VTI設定・NAT越え・性能・リモート接続・ZTNA・切り分け

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 12枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: 拠点間はIKEv2+VTI、在宅は多要素認証付きが標準。装置の脆弱性対応も設計に含める

- **2種類に分ける**: 拠点間(装置どうし)と、リモートアクセス(人の端末)
- **IKEで合意、ESPで運ぶ**: IKE SAとIPsec SAの2段階
- **ルートベースで作る**: トンネルIFにすれば経路制御・冗長・QoSが使える
- **両端の一致が全て**: 暗号方式、鍵、識別子、対象範囲、寿命
- **NAT-Tを許可**: UDP500と4500。途中にNATがあればESPはUDPに包まれる
- **VPN装置は攻撃対象**: 更新、MFA、公開範囲の限定、ログ監視を必ず行う

## スライド3: VPNの種類と選び方

**要旨**: 「何をつなぐか」と「途中の網を信用するか」で決まる

| 種類 | 接続 | 暗号化 | 長所 | 短所 | 向く場面 |
| --- | --- | --- | --- | --- | --- |
| IPsec 拠点間 (VTI) | 装置 ↔ 装置 | あり | 標準、他社接続も可 | 拠点数だけ設定が増える | 数拠点、クラウド接続 |
| DMVPN / FlexVPN | ハブ ↔ 多拠点 | あり | 拠点追加でハブの変更不要 | Cisco中心 | 10拠点以上 |
| SD-WAN | エッジ ↔ エッジ | あり | 集中管理、品質で経路選択 | 費用、製品依存 | 多拠点、複数回線 |
| IP-VPN (MPLS) | 拠点 ↔ 事業者網 | **なし** | 品質、運用委託 | 費用、暗号化は別途 | 基幹 |
| SSL-VPN / IKEv2 リモート | 端末 → 装置 | あり | 端末の全通信を通せる | 装置の公開と脆弱性 | 在宅勤務 |
| ZTNA | 端末 → アプリ | あり | アプリ単位、装置を公開しない | 対応アプリ、費用 | 在宅、委託先 |

> **設計**: 「閉域網=安全」ではない。IP-VPNは他社と論理的に分離されているだけで、暗号化はされていない。規程で暗号化が必要なら、IP-VPN上でもIPsecを重ねる

## スライド4: IKEv2とIPsec: 2段階で安全な通路を作る

**要旨**: IKE SA(制御用)を作り、その中でIPsec SA(データ用)を必要な数だけ作る

【やり取りの図: 登場者 = 拠点ルータ (開始側)、DCルータ (応答側)】
1. 拠点ルータ (開始側) → DCルータ (応答側): IKE_SA_INIT: 暗号の提案、DH公開値、乱数
2. DCルータ (応答側) → 拠点ルータ (開始側): IKE_SA_INIT: 選択結果、DH公開値、NAT検出
3. 拠点ルータ (開始側) → DCルータ (応答側): IKE_AUTH {ID、認証、対象範囲(TS)、ESP提案}
4. DCルータ (応答側) → 拠点ルータ (開始側): IKE_AUTH {ID、認証、TS、ESP選択} → 確立
5. 拠点ルータ (開始側) → DCルータ (応答側): ESPでデータ通信 (SPIで識別)
6. DCルータ (応答側) → 拠点ルータ (開始側): CREATE_CHILD_SA: 寿命前に鍵を更新

| 項目 | IKE SA | IPsec SA (Child) |
| --- | --- | --- |
| 役割 | 認証と鍵の管理 | データの暗号化 |
| 方向 | 双方向1つ | 片方向ずつ2つ |
| 通信 | UDP 500 / 4500 | ESP(50)、NAT時はUDP 4500 |
| 寿命の例 | 86,400秒 | 3,600秒 / 通信量 |
| 確認 | show crypto ikev2 sa | show crypto ipsec sa |

- **IKEv1との違い**: 往復が少ない(4メッセージ)、NAT越えと生死確認が標準、EAP認証。IKEv1は新規に使わない

- **モード**: トンネル=IPヘッダごと包む。トランスポート=GREなど、すでに外側ヘッダがある場合に使う(20B節約)

## スライド5: ポリシーベースとルートベース: 新規はルートベース

**要旨**: クラウドや他社FWとの接続では、相手の方式に合わせた設定が必要になる

| 観点 | ポリシーベース (crypto map) | ルートベース (VTI) |
| --- | --- | --- |
| 対象の決め方 | ACLで通信の組を列挙 | 経路表でトンネルIFへ向ける |
| 対象の追加 | 両端のACLを変更 | 経路の追加だけ |
| 動的経路 | 不可 | OSPF、BGPが使える |
| 冗長化 | 複雑 | 経路のコストで切替 |
| QoS、ACL、NetFlow | 物理IFのみ | トンネルIFに個別適用 |
| 対象範囲(TS) | サブネットの組ごとにSA | 0.0.0.0/0 で1組 |
| 相手がポリシー型の場合 | そのまま一致 | TSを相手に合わせる必要がある |

- **他社接続の罠**: 相手が「10.1.0.0/16 ↔ 10.2.0.0/16」のTSを要求し、自分が0.0.0.0/0だと確立しないか片方だけ通る
- **クラウド**: AWS、AzureともBGP付きルートベースが推奨。1接続に2トンネルを張り、両方を使える状態にする
- **移行**: crypto mapからVTIへは、物理IFのcrypto mapを外す瞬間に全拠点が切れる。別の公開IPで並行構築

## スライド6: 設定例: IKEv2 + SVTI + BGP

**要旨**: 証明書または拠点ごとに異なる共有鍵を使う。全拠点共通の鍵にしない

```text
crypto ikev2 proposal P1
 encryption aes-gcm-256
 prf sha384
 group 20
crypto ikev2 policy POL1
 match fvrf INET
 proposal P1
crypto ikev2 keyring KR
 peer DC1
  address 198.51.100.2
  pre-shared-key <拠点固有の32文字以上>
crypto ikev2 profile IKEP
 match fvrf INET
 match identity remote fqdn dc1.example.jp
 identity local fqdn site20.example.jp
 authentication remote pre-share
 authentication local pre-share
 keyring local KR
 dpd 10 3 periodic
```

```text
crypto ipsec transform-set TS esp-gcm 256
 mode tunnel
crypto ipsec profile IPP
 set security-association lifetime
   seconds 3600
 set transform-set TS
 set pfs group20
 set ikev2-profile IKEP
!
interface Tunnel1
 ip address 172.16.20.1 255.255.255.252
 ip mtu 1400
 ip tcp adjust-mss 1360
 tunnel source GigabitEthernet0/0/0
 tunnel mode ipsec ipv4
 tunnel destination 198.51.100.2
 tunnel vrf INET
 tunnel protection ipsec profile IPP
!
router bgp 65020
 neighbor 172.16.20.2 remote-as 65010
```

> **設計**: 識別子(identity)をFQDNにすると、拠点側のIPが変わる回線でも相手を特定できる。match fvrf は、外側をVRFで分けた構成で必須

## スライド7: 冗長設計: 回線・装置・トンネルの3つを分けて考える

**要旨**: 「トンネルは2本あるが、同じ回線・同じ装置」では意味がない

【構成図】
- 箱: 拠点LAN、拠点RT1、拠点RT2、回線A、回線B、DC-RT1、DC-RT2、DC
- 線: 拠点LAN — 拠点RT1
- 線: 拠点LAN — 拠点RT2
- 線: 拠点RT1 — 回線A
- 線: 回線A — DC-RT1 (Tu1 主)
- 線: 拠点RT2 — 回線B
- 線: 回線B — DC-RT2 (Tu2 副)
- 線: 拠点RT1 — 拠点RT2 (iBGP)
- 線: DC-RT1 — DC
- 線: DC-RT2 — DC

| 故障 | 切替の仕組み | 目標 |
| --- | --- | --- |
| 回線断 | DPD/BFD → BGP | 数秒〜30秒 |
| 拠点装置断 | HSRP+BGP | 3秒 |
| DC装置断 | BGPで別装置へ | 数秒 |
| DC全体 | 別DCへのTu3 | 経路の重みで自動 |

- **検知**: DPD 10秒×3回=約30秒。速くしたければBFDをトンネル上で動かす
- **方向をそろえる**: LPとプリペンドで主トンネルに両方向を寄せる

- **装置のHA**: FWのActive/StandbyでSAを同期する製品なら、再確立なしで切り替わる
- **鍵更新の衝突**: 両端の寿命が同じだと同時に更新が走る。片側を1割ほど短くする

## スライド8: NAT越え・フィルタ・固定IPのない拠点

**要旨**: 途中の装置で落ちる原因と、片側が動的IPの場合の構成

| 許可が必要な通信 | 用途 | 備考 |
| --- | --- | --- |
| UDP 500 | IKEの開始 | 両方向 |
| UDP 4500 | NAT検出後のIKEとESP | NAT-T。Keepaliveは20秒程度 |
| IPプロトコル50 (ESP) | NATがない場合のデータ | 「ポート50」ではない |
| ICMP Type3 Code4 | 経路MTU探索 | 遮断すると大きい通信が停止 |

- **NATの検出**: IKE_SA_INITで送ったIPのハッシュと、実際のIPを比べて自動判定する
- **強制的なUDP化**: ESPを通さない回線では、NATがなくても4500に固定する設定を使う

| 拠点の状況 | 構成 |
| --- | --- |
| 固定IPあり | 両方から開始できる。相互にアドレス指定 |
| 動的IP (PPPoE等) | 拠点側から開始。DC側は任意の相手を識別子で認証 |
| CGNAT・MAP-E | 拠点側から開始+NAT-T。DC側は固定IP必須 |
| 両方とも動的 | どちらかに固定IPを契約、またはクラウド上の中継点 |

- **家庭用ルータの「IPsecパススルー」**: 複数台が同じ相手へ接続すると失敗しやすい。NAT-Tを使えば不要
- **確認**: show crypto ikev2 sa detailed の NAT-T is detected

## スライド9: 性能設計: 暗号化スループットとパケットサイズ

**要旨**: カタログ値は大きなパケットでの測定。実環境は半分以下を見込む

【グラフ】IPsec(GCM、トンネル)での帯域効率 (%) 元のIPパケット長ごと
| 項目 | 効率(%) |
| --- | --- |
| 64B (小) | 52.5 |
| 200B (音声) | 77.5 |
| 512B | 89.8 |
| 1400B (大) | 96 |

- **計算条件**: 追加分を58B(外側IP20+ESP8+IV8+詰め物等6前後+ICV16)とした目安。64÷122=52.5%
- **音声への影響**: G.711の1通話は暗号化で約80kbps→約100kbpsに増える
- **装置の選定**: 「IMIX」または「1400B」の条件を確認し、FW・IPS・QoSを同時に使った値で判断
- **複数コア**: 1本のトンネルが1コアに固定される機種では、合計性能が出ない。トンネルを分ける
- **再送窓**: 並列処理やQoSで順序が入れ替わると再送攻撃とみなされ破棄される。窓を1024に拡大

```text
crypto ipsec security-association replay window-size 1024
# show crypto ipsec sa | include pkts|drop|replay
# show platform hardware crypto-device utilization
```

## スライド10: リモートアクセスとZTNA: 「網に入れる」から「アプリに通す」へ

**要旨**: VPN装置の脆弱性は侵入経路の上位。方式の選択と運用体制をセットで決める

| 観点 | 従来型VPN (SSL/IKEv2) | ZTNA / SSE |
| --- | --- | --- |
| 接続先 | 社内ネットワーク全体 | 許可されたアプリだけ |
| 認証 | ID+MFA(接続時) | ID+MFA+端末の状態を継続評価 |
| 公開 | 装置をインターネットに公開 | コネクタが内側から外へ接続。公開不要 |
| 侵入時の広がり | 大きい | 小さい |
| 対応アプリ | ほぼ全て | Web、RDP、SSH中心。双方向通信は苦手 |
| 費用 | 装置と保守 | 利用者数の月額 |

- **分割トンネル**: 社内宛だけVPN、M365等は直接。帯域は節約できるが、端末側の防御(EDR、DNSフィルタ)が前提
- **帯域の見積**: 同時接続300人×1.5Mbps=450Mbps。全通信を通すなら会議分を加算
- **同時接続ライセンス**: 災害時は平常の3〜5倍になる

> **注意**: SSL-VPN装置の必須対策: ①MFAの全員必須 ②公開後すぐに適用できる更新手順(緊急時は停止も判断) ③管理画面を外部に公開しない ④退職者IDの即時停止 ⑤接続ログの監視(国外、深夜、同一IDの同時利用)

## スライド11: 切り分け: フェーズごとに止まる場所を見つける

**要旨**: IKEが上がらないのか、IPsecが上がらないのか、上がっているのに通らないのか

【流れ図】
1. **1 到達性**: 外側IPへのping、UDP500/4500
2. **2 IKE SA**: ikev2 sa → READY
3. **3 IPsec SA**: ipsec sa の encaps/decaps (強調)
4. **4 経路**: トンネル向きの経路、戻り
5. **5 MTU**: df-bit ping、MSS

| 症状 | 原因 | 対処 |
| --- | --- | --- |
| IKE SAが出ない | UDP500遮断、経路、相手未設定 | 両端でキャプチャ、FWログ |
| NO_PROPOSAL_CHOSEN | 暗号・グループの不一致 | 両端の提案を1つに統一 |
| AUTHENTICATION_FAILED | 鍵違い、識別子違い、証明書期限 | identityの形式(address/fqdn)を確認 |
| TS_UNACCEPTABLE | 対象範囲の不一致 | 相手がポリシー型か確認 |
| encapsだけ増える | 相手に届かない、戻りがない | ESP/4500の遮断、相手側の経路 |
| decapsだけ増える | 自分側の経路・ACL | トンネル向きの経路 |
| 定期的に切れる | 寿命の不一致、DPD、回線の再接続 | 鍵更新のログ時刻と照合 |

```text
# show crypto ikev2 sa detailed
# show crypto ipsec sa peer 198.51.100.2 | include encaps|decaps|error
# debug crypto condition peer ipv4 198.51.100.2      ! 必ず相手を限定してから debug crypto ikev2
```

## スライド12: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 方式 | 拠点間/多拠点/人 | VTI / DMVPN / ZTNA |
| 暗号 | IKE、ESP、PFS | GCM-256、SHA384、group20 |
| 認証 | 証明書 / 固有の鍵 | 拠点ごとに別、年1回更新 |
| 回線 | 固定IP、NAT、MTU | DC側固定、1400/1360 |
| 冗長 | 回線・装置・DC | 2本、BGPで主副 |
| 性能 | 同時機能ありの実測 | 帯域の2倍の処理能力 |
| 更新 | 脆弱性対応の時間 | 緊急は72時間以内など |

**参考規格・資料**

- **RFC 7296**: IKEv2
- **RFC 4301 / 4303**: IPsec構成 / ESP
- **RFC 3948**: NAT-T(UDPカプセル化)
- **RFC 8221 / 8247**: 推奨アルゴリズム
- **NIST SP 800-77 / 800-207**: IPsec VPN / ゼロトラスト
- **IPA・JPCERT/CC**: VPN装置の注意喚起
