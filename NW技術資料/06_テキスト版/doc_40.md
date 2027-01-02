# 資料40 QoSとクラスマップ (MQC)

DSCP・分類・キューイング・シェーピング/ポリシング・設計値・設定・検証

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 13枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: QoSは帯域を増やさない。混んだときに「誰を待たせるか」を決める仕組み

- **効くのは輻輳時だけ**: 空いている回線では何も変わらない
- **3段階で組む**: class-map(分類)→ policy-map(処理)→ service-policy(適用)
- **入口で印、出口で制御**: 端末に近い所でDSCPを付け、以降は印だけを見る
- **優先キューは絞る**: 音声・映像の合計で33%以内を目安に
- **契約帯域で整形**: 出口でシェーピングしないと優先制御が効かない
- **両端で設計**: 自社だけでなく事業者網のクラス対応まで確認

**※ 用語**: 輻輳 (ふくそう) = 混雑して、あふれそうな状態 / シェーパー = 超えた分をためて、ならして送る / DSCP = 優先度を表す、IPの見出しの印

## スライド3: なぜ必要か: 遅延・ジッタ・損失はキューで生まれる

**要旨**: 速い回線から遅い回線へ出る場所、多数から1つへ集まる場所で待ち行列ができる

【構成図】
- 箱: 1Gbps、1Gbps、出口キュー、WAN 100Mbps
- 線: 1Gbps → 出口キュー
- 線: 1Gbps → 出口キュー
- 線: 出口キュー → WAN 100Mbps (ここで待つ)

| 通信 | 遅延 | ジッタ | 損失 | 性質 |
| --- | --- | --- | --- | --- |
| 音声 | 片道150ms | 30ms | 1% | 小さく一定 |
| 対話型映像 | 片道150〜200ms | 50ms | 0.1〜1% | 大きく変動 |
| 業務アプリ | RTT 100ms程度 | — | TCPが回復 | 応答時間重視 |
| ファイル転送 | 許容 | — | TCPが回復 | 空いた分を全部使う |
| 制御(OSPF等) | — | — | 不可 | 少量だが最重要 |

- **計算**: 100Mbps出口に1500Bが100個溜まると、1500×8×100÷100M=12ms待つ。10Mbpsなら120ms
- **マイクロバースト**: 平均30%でも、瞬間的に集中すればキューがあふれる

- **QoSでは解決しない**: 帯域の恒常的な不足、サーバの処理遅延、無線の電波不良、インターネット区間の品質
- **まず測る**: どのIFのどのキューで破棄が起きているかを確認してから設計する

**※ 用語**: RTT = 送ってから返事が戻るまでの往復の時間 / ジッタ = 遅れのばらつき。音声が途切れる原因 / マイクロバースト = 一瞬だけの混雑。平均の数字には出ない

## スライド4: 印の付け方: DSCP・CoS・WMMの対応

**要旨**: 標準的なクラス分けに合わせると、他社機器や事業者網との対応が取りやすい

| 用途 | DSCP | 10進 | CoS | キューの扱い |
| --- | --- | --- | --- | --- |
| ネットワーク制御 | CS6 | 48 | 6 | 専用に少量確保 |
| 音声 | **EF** | 46 | 5 | 優先キュー |
| 対話型映像(会議) | AF41 | 34 | 4 | 優先または保証 |
| 呼制御 | CS3 | 24 | 3 | 保証 |
| 業務重要データ | AF31 / AF21 | 26 / 18 | 3 / 2 | 保証+WRED |
| 既定 | DF (0) | 0 | 0 | 残り全部 |
| 低優先(バックアップ) | CS1 / LE | 8 / 1 | 1 | 最小 |

- **AFの読み方**: AFxy の x=クラス(1〜4)、y=捨てやすさ(1〜3)。DSCP=8x+2y。AF41=34
- **ToS値との変換**: DSCP×4。EFは184。ping -Q や IP SLAのtosで使う
- **クラス数**: 実装は4〜8クラスで十分。12分類は「将来の対応表」として持つ
- **無線**: AP側でWMMのAC_VO/VI/BE/BKに変換。端末→APの上りは端末の設定次第

【パケットの図: 左から順】
- IPv4 ToSフィールド: [DSCP 6bit: 優先度の分類] [ECN 2bit: 輻輳の通知]

**※ 用語**: ECN = 捨てる代わりに「混んでいます」の印を付ける仕組み / DF = 「途中で分割しないで」の印 / IP SLA = 機器が自分で、到達性や遅れを測る機能 / 輻輳 (ふくそう) = 混雑して、あふれそうな状態 / DSCP = 優先度を表す、IPの見出しの印

## スライド5: クラスマップの書き方: 条件の組み合わせ

**要旨**: match-all はAND、match-any はOR。既定は match-all

```text
! 端末側: アプリを識別して印を付ける
class-map match-any VOICE-IN
 match protocol rtp-audio
 match access-group name RTP-PORTS
class-map match-any MEETING-IN
 match protocol ms-teams
 match protocol webex-media
class-map match-all ERP-IN
 match access-group name ERP-FLOWS
!
! WAN側: 印だけを見る
class-map match-any VOICE
 match dscp ef
class-map match-any VIDEO
 match dscp af41
class-map match-any CRITICAL
 match dscp af31 af21 cs3
class-map match-any CONTROL
 match dscp cs6
class-map match-any SCAVENGER
 match dscp cs1
```

| 条件 | 例 | 注意 |
| --- | --- | --- |
| DSCP | match dscp ef | WAN側の基本。軽い |
| ACL | match access-group name … | 確実。IP・ポートの変更に追従が必要 |
| NBAR (アプリ識別) | match protocol … | 暗号化通信は推定。CPU・対応機種 |
| CoS / VLAN | match cos 5 | トランク上 |
| 否定 | match not dscp ef | 読みにくいので最小限に |
| 入れ子 | match class-map X | 複雑な条件を分割 |

> **設計**: class-map 名は「用途+位置」で統一する(VOICE-IN / VOICE)。評価は policy-map に書いた class の順で、最初に一致したクラスで処理される

**※ 用語**: DSCP = 優先度を表す、IPの見出しの印

## スライド6: ポリシーマップの部品: 何をさせるか

**要旨**: 優先・保証・整形・制限・早期破棄の5つを組み合わせる

| 命令 | 動作 | 使いどころ | 注意 |
| --- | --- | --- | --- |
| priority (LLQ) | 最優先で送る。上限を超えると破棄 | 音声 | 合計33%以内。入れすぎると他が止まる |
| bandwidth / remaining | 混雑時の最低保証。空けば超過可 | 業務データ | 保証は上限ではない |
| shape | 超過分を待たせて一定速度に | WAN出口 | 遅延が増える。バッファを使う |
| police | 超過分を破棄または印を下げる | 入口制限、CoPP | TCPの速度が大きく落ちる |
| random-detect (WRED) | あふれる前に確率的に捨てる | TCP中心のクラス | 音声には使わない |
| fair-queue | フローごとに公平化 | 既定クラス | 1つの大きな通信の独占を防ぐ |
| set dscp | 印を付ける | 端末側の入口 | 信頼境界でのみ |

- **シェーパーとポリサー**: 自分が送る側ではシェーパー、相手から受ける側ではポリサー。受信側の輻輳は送信側でしか制御できない

- **Tc・Bc**: シェーパーは短い周期(Tc)ごとに送る。音声があるなら Tc=10ms程度(Bc=CIR×0.01)にして待ち時間を抑える

**※ 用語**: ポリサー = 決めた速さを超えた分を、その場で捨てる / CoPP = 機器自身のCPUに届く通信の量を、制限する機能 / LLQ = 音声などを、先に出す待ち行列 / 輻輳 (ふくそう) = 混雑して、あふれそうな状態 / シェーパー = 超えた分をためて、ならして送る

## スライド7: WAN出口の設計値: 200Mbps回線の例

**要旨**: 積み上げで帯域を決め、合計を100%にする

| クラス | DSCP | 根拠 | 割当 | 方式 |
| --- | --- | --- | --- | --- |
| CONTROL | CS6 | 経路制御・BFD | 5% (10M) | bandwidth |
| VOICE | EF | 同時60通話×100kbps=6M | 10% (20M) | priority |
| VIDEO | AF41 | 同時20人×2.5M=50M | 23% (46M) | priority または bandwidth |
| CRITICAL | AF31/21, CS3 | 基幹・呼制御 | 30% (60M) | bandwidth + WRED |
| SCAVENGER | CS1 | 更新・バックアップ | 2% (4M) | bandwidth |
| 既定 | 0 | Web・メール | 30% (60M) | fair-queue + WRED |

【グラフ】帯域配分 (%)
| 項目 | % |
| --- | --- |
| CONTROL | 5 |
| VOICE | 10 |
| VIDEO | 23 |
| CRITICAL | 30 |
| SCAVENGER | 2 |
| 既定 | 30 |

- **優先の合計**: 音声10%+映像23%=33%。映像をpriorityに入れる場合の上限目安
- **映像の不足**: 計算上50Mに対し46M。帯域適応で画質が少し下がるだけなので許容。許容できないなら増速

- **既定クラスを守る**: 25%以上を残す。Webが極端に遅いと、全体の不満につながる
- **見直し**: 四半期ごとにクラス別の使用量と破棄数を確認し、割当を調整

**※ 用語**: BFD = 短い間隔で合図を送り、相手の故障を1秒前後で見つける / DSCP = 優先度を表す、IPの見出しの印

## スライド8: 設定例1: 入口で分類して印を付け、出口のキューを定義する

**要旨**: アプリの識別は端末側の入口だけ。WAN側はDSCPだけを見る

**アクセス側 (入力)**

```text
policy-map MARK-IN
 class VOICE-IN
  set dscp ef
 class MEETING-IN
  set dscp af41
 class ERP-IN
  set dscp af31
 class class-default
  set dscp default
!
interface Vlan120
 service-policy input MARK-IN
```

**WAN側 (出力キュー)**

```text
policy-map WAN-QUEUE
 class CONTROL
  bandwidth percent 5
 class VOICE
  priority percent 10
 class VIDEO
  priority percent 23
 class CRITICAL
  bandwidth percent 30
  random-detect dscp-based
 class SCAVENGER
  bandwidth percent 2
 class class-default
  bandwidth percent 30
  fair-queue
  random-detect dscp-based
```

> **設計**: class-default で DSCP を 0 に戻すのは、端末が勝手に付けた印を消すため。IP電話のように信頼する機器は、先に専用クラスで受ける

**※ 用語**: DSCP = 優先度を表す、IPの見出しの印

## スライド9: 設定例2: 階層型シェーピングで契約帯域に合わせる

**要旨**: 親で200Mbps契約の95%に整形し、子のキューで優先順位を付ける

```text
policy-map SHAPE-200M
 class class-default
  shape average 190000000
   service-policy WAN-QUEUE
!
interface GigabitEthernet0/0/0
 service-policy output SHAPE-200M
!
! DMVPNハブ: 拠点ごとに整形
interface Tunnel0
 nhrp map group SITE-50M
  service-policy output SHAPE-50M
!
! 暗号化前のIP・ポートで分類したい場合
interface Tunnel0
 qos pre-classify
!
# show policy-map interface Gi0/0/0
```

- **階層の意味**: 物理は1Gなので、整形しないと装置内では輻輳せず、キューが動かない。親で「200Mの出口」を作ることで子の優先制御が働く
- **percentの基準**: 子のpercentは親のshape値(190M)に対する割合
- **DMVPN**: ハブの1つのトンネルに多数の拠点がつながる。拠点側が申告したグループ名に応じて整形する
- **暗号化とDSCP**: DSCPは外側ヘッダへ自動で写される。印で分類するなら pre-classify は不要
- **適用先**: 整形は物理IFかトンネルの一方。両方に階層を重ねると対応外になる機種が多い

**※ 用語**: 輻輳 (ふくそう) = 混雑して、あふれそうな状態 / シェーパー = 超えた分をためて、ならして送る / DSCP = 優先度を表す、IPの見出しの印

## スライド10: CatalystスイッチでのQoS: ルータと同じ書き方でも中身が違う

**要旨**: ハードウェアのキュー数とバッファに制約がある。印は既定で信頼される

| 項目 | Catalyst 9000 (UADP) の考え方 |
| --- | --- |
| 信頼 | 既定でDSCP/CoSをそのまま通す(旧mls qosと逆)。端末ポートで付け直す設定が必要 |
| 出口キュー | 1ポート8キュー。優先キュー1〜2+通常6〜7など |
| しきい値 | 1キュー内でDSCPごとに破棄の順番を付ける(WTD) |
| バッファ | ポート間で共有。qos queue-softmax-multiplier で瞬間的な集中を吸収 |
| 適用範囲 | ポート単位。SVIは入力の分類・印付けのみなど制限あり |
| 自動設定 | auto qos voip cisco-phone 等。生成された内容を確認してから採用 |

```text
interface Gi1/0/10
 service-policy input MARK-IN
 service-policy output ACC-OUT
!
qos queue-softmax-multiplier 1200
!
# show platform hardware fed
   switch active qos queue
   stats interface Gi1/0/10
# show policy-map interface
   Gi1/0/10
```

- **LANでも必要な場所**: アップリンク(多数→1本)、10G→1Gの速度差がある出口。総破棄(Total output drops)が増えるポートから着手
- **信頼境界**: IP電話は信頼、その先のPCは付け直す。端末が自分でEFを付けて優先を奪うのを防ぐ

**※ 用語**: SVI = VLANに付ける仮想のIF。interface Vlan10 のこと / DSCP = 優先度を表す、IPの見出しの印

## スライド11: 事業者網・トンネル・クラウドをまたぐQoS

**要旨**: 自社の印が網の中でも守られるかを、対応表で確認する

【構成図】
- 箱: 拠点 6クラス、IP-VPN 3〜4クラス、DC 6クラス
- 線: 拠点 6クラス → IP-VPN 3〜4クラス (写像)
- 線: IP-VPN 3〜4クラス → DC 6クラス (写像)

| 自社のクラス | 事業者の例 | 注意 |
| --- | --- | --- |
| EF、CS6 | 最優先 (契約帯域の20%など) | **超過は破棄**されることが多い。契約量を確認 |
| AF41、AF31 | 優先 | クラス内での区別はなくなる |
| 0、CS1 | ベストエフォート |   |

- **印の書き換え**: 網内で書き換えられる場合、受信側で付け直す
- **インターネットVPN**: 途中では優先されない。出口の整形だけが有効
- **受信側の混雑**: 下りの優先はDC側ルータの出口で拠点ごとに整形する
- **クラウド専用線**: 事業者側で印を見ない場合がある。自社側の出口で整形
- **Web会議**: SaaS側から来る下りの印は当てにできない。拠点側での付け直しと帯域確保

## スライド12: 検証と切り分け: クラスごとのカウンタで判断

**要旨**: 「設定が入っている」ことと「狙ったクラスに入っている」ことは別

**表示例(要約)**

```text
# show policy-map interface Gi0/0/0 output
 Class-map: VOICE (match-any)
   182344 packets, 36468800 bytes
   5 minute offered rate 4820000 bps, drop rate 0
   Priority: 10% (19000 kbps), b/w exceed drops: 0
 Class-map: CRITICAL (match-any)
   5 minute offered rate 71200000 bps, drop rate 3400000
   bandwidth 30% (57000 kbps)
```

- **読み方**: VOICEは破棄0で正常。CRITICALは保証57Mに対し71Mの要求があり、超過分の一部を破棄
- **offeredが0**: 分類に失敗している。印が付いていない
- **既定に偏る**: 想定外の通信。NetFlowで中身を見る

| 試験 | 方法 | 合格の例 |
| --- | --- | --- |
| 分類 | ping -Q 184、iperf3 -S 184 | VOICEのカウンタが増える |
| 優先 | 帯域を埋めた状態で通話 | MOS 4.0以上、損失1%以下 |
| 整形 | iperf3で最大送出 | 190Mbps前後で頭打ち、網側の破棄0 |
| 公平 | 2種の通信を同時に流す | 割当比に近い速度 |

**※ 用語**: NetFlow = だれがどれだけ通信したかの、記録

## スライド13: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| クラス | 数、DSCP、用途 | 6クラス |
| 信頼境界 | 付け直す場所 | アクセスの入口 |
| 優先量 | 音声・映像の計算 | 33%以内 |
| 整形 | 契約帯域の95% | 190Mbps |
| 事業者 | 対応表、超過時の扱い | EFは契約量以内 |
| LAN | アップリンク、バッファ | 破棄の多いポートから |
| 検証 | 混雑を作って確認 | iperf3+通話 |

**参考規格・資料**

- **RFC 4594**: DiffServクラスの設定指針
- **RFC 2597 / 3246**: AF / EF
- **RFC 8622**: LE(低優先)
- **RFC 8325**: WMMとの対応
- **Cisco**: QoS: Modular QoS CLI設定ガイド
- **Cisco**: Catalyst 9000 QoSホワイトペーパー

**※ 用語**: DSCP = 優先度を表す、IPの見出しの印
