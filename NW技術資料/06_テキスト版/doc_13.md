# 資料13 スイッチングとVLAN設計

MAC学習・802.1Q・VLAN割当・トランク・EtherChannel・L2セキュリティ

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 11枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: VLANは「セキュリティ・障害範囲・管理」の3つの境界。延ばすほど危険が増える

- **スイッチはMACで転送**: 学習・転送・フラッディング・エージングの4動作
- **VLAN=1サブネット**: 1対1で対応させ、番号もそろえる
- **使わないVLAN 1**: 管理・ネイティブ・業務のどれにも使わない
- **トランクは最小限**: allowed vlanを明示し、DTPを止める
- **束ねるならLACP**: EtherChannelでSTPのブロックを避け、帯域を有効に使う
- **アクセスポートを守る**: BPDU Guard・DHCP Snooping・DAI・802.1Xを標準設定に入れる

**※ 用語**: フラッディング = 行き先の口が分からず、同じVLANの全部の口へ流すこと / エージング = 使われない情報を、時間で消すこと / スヌーピング = スイッチが通信をのぞいて、必要な口を覚えること / DAI = うそのARPを、スイッチが見つけて捨てる機能 / BPDU Guard = 端末の口にスイッチがつながれたら、口を止める機能 / 802.1X = つなぐ前に、人や端末を確かめる仕組み / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド3: MACアドレス学習と転送の4動作

**要旨**: 転送先が分からないフレームは同じVLANの全ポートへ流れる。表の容量と時間が性能に直結する

【流れ図】
1. **学習**: 送信元MACと受信ポートを表に記録
2. **転送**: 宛先MACが表にあればそのポートだけへ
3. **フラッディング**: 未学習・ブロードキャストは同一VLANの全ポートへ (強調)
4. **フィルタ**: 受信ポートと同じ先なら破棄
5. **エージング**: 300秒通信がなければ削除

| 現象 | 原因 | 対処 |
| --- | --- | --- |
| MAC移動が頻発 (MACFLAP) | ループ、無線ローミング、NICチーミングの不一致 | show mac address-table、該当2ポートを追う |
| 常時フラッディング | 非対称経路でMACが消える | ARPタイマーをMACより短く、経路の対称化 |
| MAC表あふれ | 攻撃ツール、大規模L2 | ポートセキュリティ、VLAN分割 |

```text
# show mac address-table dynamic
# show mac address-table count
# show mac address-table address
     0011.2233.4455
# show logging | include MACFLAP
```

**※ 用語**: 非対称経路 = 行きと帰りで、違う道を通ること / フラッディング = 行き先の口が分からず、同じVLANの全部の口へ流すこと / エージング = 使われない情報を、時間で消すこと

## スライド4: 802.1Qタグ: VLAN情報はトランク区間でだけ付く

**要旨**: 端末側(アクセスポート)ではタグなし。両端のネイティブVLAN不一致が典型的な事故

【パケットの図: 左から順】
- タグなし: [宛先MAC 6B] [送信元MAC 6B] [Type 2B] [データ 46〜1500B] [FCS 4B]
- 802.1Q: [宛先MAC 6B] [送信元MAC 6B] [TPID 0x8100] [PCP/DEI/VID 3+1+12bit] [Type 2B] [データ 46〜1500B] [FCS 4B]

| ポート種別 | タグ | 用途 |
| --- | --- | --- |
| アクセス | なし。1VLANに所属 | PC、サーバ、プリンタ |
| アクセス+音声VLAN | PC=なし、電話=タグ付き | IP電話の配下にPC |
| トランク | あり(ネイティブのみなし) | スイッチ間、AP、仮想化基盤 |
| ルーテッドポート | なし。L3 | 機器間のL3接続 |

- **ネイティブVLAN**: 未使用の専用VLAN(例 999)に統一し、必要ならネイティブにもタグを付ける(vlan dot1q tag native)
- **二重タグ攻撃**: 端末がネイティブVLANに所属していると、別VLANへ侵入される経路になる
- **VLAN範囲**: 1〜1005が標準、1006〜4094が拡張。1002〜1005は予約
- **PCP**: 3ビットの優先度。CoSとしてQoSに使う

**※ 用語**: CRC / FCS = 壊れていないかを確かめる検査の値

## スライド5: VLAN割当の設計: 用途で分け、番号と名前に規則を持たせる

**要旨**: 部署単位で分けすぎると管理が破綻する。通信制御の単位で分けるのが実用的

| VLAN | 名前 | サブネット例 | 接続先・制御 |
| --- | --- | --- | --- |
| 120 | TYO-3F-PC | 10.20.120.0/24 | 業務サーバ、インターネット |
| 130 | TYO-3F-VOICE | 10.20.130.0/24 | 呼制御サーバ、電話どうし |
| 140 | TYO-WLAN-CORP | 10.20.140.0/22 | PCと同等。802.1X必須 |
| 150 | TYO-GUEST | 10.20.150.0/24 | インターネットのみ |
| 160 | TYO-IOT | 10.20.160.0/24 | 指定サーバのみ |
| 190 | TYO-MGMT | 10.254.20.0/24 | 運用端末からのみ |
| 998 | PARKING | なし(SVIなし) | 未使用ポート収容 |
| 999 | NATIVE | なし | トランクのネイティブ専用 |

- **分ける基準**: 通信相手が違う、信頼度が違う、機器が弱い、量が多い、のどれかに当たるとき
- **分けない基準**: 「部署が違うだけ」で通信ルールが同じなら同一VLANでよい。802.1X+SGT/ACLで人単位に制御する方法もある
- **範囲**: 1フロアまたは1スタックに閉じる。無線は集中制御で例外を許容
- **数の目安**: 1拠点8〜12種類程度なら運用できる

> **設計**: 番号規則の例: 百の位=拠点内の階、十の位=用途。第3オクテットに255の上限があるため、VLAN 256以上と番地を対応させる方法は先に決めておく

**※ 用語**: SGT = 利用者や端末に付ける、グループの札 / SVI = VLANに付ける仮想のIF。interface Vlan10 のこと / 802.1X = つなぐ前に、人や端末を確かめる仕組み

## スライド6: VLAN間ルーティング: L3スイッチのSVIが標準

**要旨**: ルータの1本足(Router on a Stick)は小規模拠点か検証用に限る

【構成図】
- 箱: PC VLAN120、電話 VLAN130、サーバ VLAN210、L3SW   SVI120 / 130 / 210
- 線: PC VLAN120 — L3SW   SVI120 / 130 / 210 (GW .120.1)
- 線: 電話 VLAN130 — L3SW   SVI120 / 130 / 210 (GW .130.1)
- 線: サーバ VLAN210 — L3SW   SVI120 / 130 / 210 (GW .210.1)

```text
ip routing
vlan 120
 name TYO-3F-PC
!
interface Vlan120
 description TYO-3F-PC
 ip address 10.20.120.1 255.255.255.0
 ip helper-address 10.1.1.67
 ip access-group V120-IN in
 no ip redirects
 no ip proxy-arp
 no shutdown
```

| 方式 | 性能 | 向く場面 | 注意 |
| --- | --- | --- | --- |
| SVI | ハードウェア転送で高速 | 標準 | VLANにUPポートがないとSVIもDOWN |
| ルーテッドポート | 同上 | SW間・WAN接続 | STPが不要になる |
| ルータのサブIF | 1本の回線を往復共有 | 小規模拠点 | 帯域が半分になる |
| FWで集約 | FW性能に依存 | VLAN間も検査したい | FWが止まると全VLANが孤立 |

**※ 用語**: SVI = VLANに付ける仮想のIF。interface Vlan10 のこと

## スライド7: トランク設計: 許可VLANを絞り、自動交渉を止める

**要旨**: 「全VLAN許可・自動」は楽だが、意図しないVLAN延伸とSTP負荷の原因になる

```text
! スイッチ間トランク (EtherChannel)
interface range TenGigabitEthernet1/1/1 - 2
 description to DIST-SW1/2
 switchport mode trunk
 switchport nonegotiate
 switchport trunk native vlan 999
 switchport trunk allowed vlan 120,130,140,190
 channel-group 1 mode active
!
interface Port-channel1
 switchport mode trunk
 switchport nonegotiate
 switchport trunk native vlan 999
 switchport trunk allowed vlan 120,130,140,190
!
! 追加時は必ず add を付ける
!  switchport trunk allowed vlan add 150
```

- **add忘れ**: allowed vlan 150 とだけ打つと既存VLANが全て消え、全断する。変更手順書に必ず明記
- **DTP**: switchport nonegotiateで停止。端末からのトランク化を防ぐ
- **VTP**: 意図しない全消去を避けるためtransparentまたはoff。使うならv3でプライマリを固定
- **確認**: show interfaces trunk の「allowed」「active」「forwarding」の3段を比べる

> **注意**: 遠隔作業でトランクを触るときは reload in 10 や configure terminal revert timer 10 を仕掛け、自分が切れても戻るようにする

**※ 用語**: EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド8: EtherChannel: 複数リンクを1本に見せ、STPのブロックをなくす

**要旨**: 1セッションは1本の物理リンクしか使わない。分散の単位(ハッシュ)を理解して使う

| 方式 | プロトコル | 両端の組み合わせ | 推奨 |
| --- | --- | --- | --- |
| LACP | 802.3ad/802.1AX | active – active / passive | **標準。常にactive** |
| PAgP | Cisco独自 | desirable – auto | 新規では不要 |
| 静的(on) | なし | on – on | 誤配線でループ。やむを得ない相手だけ |

- **ハッシュ**: 送信元・宛先IPとポートの組み合わせで分散。NATの内側など1対1の通信が多いと片寄る
- **本数**: 2・4・8本だと均等になりやすい
- **最小リンク数**: port-channel min-links 2 で、1本に減ったら束ごと落とし迂回させる選択もできる
- **lacp rate fast**: 検知を90秒→3秒に短縮。両端の対応を確認
- **複数筐体**: スタック、StackWise Virtual、vPCなら別筐体の2台へ束ねられる

```text
port-channel load-balance
  src-dst-mixed-ip-port
!
# show etherchannel summary
! (P)=束ねた (I)=単独 (s)=停止
# show etherchannel load-balance
# show interfaces port-channel 1
     counters
```

> **設計**: 束ねる条件は、速度・全二重・トランク設定・許可VLANがメンバー間で同一であること。設定はPort-channel側に入れて反映させる

**※ 用語**: SVL = 2台のCatalystを、1台に見せる機能 / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド9: アクセスポートの標準設定: 1つのテンプレートで攻撃と誤接続を防ぐ

**要旨**: ループ・不正DHCP・ARP偽装・なりすまし接続を、端末に一番近い場所で止める

```text
ip dhcp snooping
ip dhcp snooping vlan 120,130
ip arp inspection vlan 120
errdisable recovery cause bpduguard
errdisable recovery interval 300
!
interface range GigabitEthernet1/0/1 - 44
 switchport mode access
 switchport access vlan 120
 switchport voice vlan 130
 switchport nonegotiate
 spanning-tree portfast
 spanning-tree bpduguard enable
 ip dhcp snooping limit rate 20
 ip verify source
interface Port-channel1
 ip dhcp snooping trust
 ip arp inspection trust
interface range GigabitEthernet1/0/45 - 48
 switchport access vlan 998
 shutdown
```

| 機能 | 止めるもの |
| --- | --- |
| BPDU Guard | スイッチの勝手な接続、ループ |
| DHCP Snooping | 不正なDHCPサーバ |
| DAI | ARP偽装による盗聴 |
| IP Source Guard | 送信元IPの詐称 |
| ストーム制御 | ブロードキャストの急増 |
| 802.1X / MAB | 未許可端末の接続 |
| 未使用ポート閉塞 | 物理的な侵入 |

> **注意**: DAIとIP Source GuardはDHCP Snoopingの表を参照する。固定IP端末は静的バインディングかARP ACLで登録しないと通信が止まる

**※ 用語**: ストーム制御 = 全員宛の通信が増えすぎたら、止める機能 / MAB = 802.1Xが使えない機器を、MACアドレスで認証すること / スヌーピング = スイッチが通信をのぞいて、必要な口を覚えること / DAI = うそのARPを、スイッチが見つけて捨てる機能 / BPDU Guard = 端末の口にスイッチがつながれたら、口を止める機能 / 802.1X = つなぐ前に、人や端末を確かめる仕組み

## スライド10: L2延伸の判断: 延ばす前に代替手段を検討する

**要旨**: 「VMを動かしたい」「同じIPで移転したい」という要望が多いが、障害範囲も一緒に延びる

| 方法 | 内容 | 障害範囲 | 使いどころ |
| --- | --- | --- | --- |
| VLANをトランクで延伸 | 全スイッチに同じVLAN | 全体に広がる | 同一建物内、短期の移行 |
| L2VPN・広域Ethernet | 拠点間で同一L2 | 拠点間に広がる | 移転時の一時利用 |
| VXLAN EVPN | L3網の上に仮想L2 | 下位網はL3で分離 | DC、多数の仮想サーバ |
| アクセスまでL3化 | VLANをSW内で完結 | 1台に限定 | 新設キャンパス |
| 名前・LBで解決 | IPを変えDNSやGSLBで切替 | なし | DR、クラウド移行 |

- **延伸を許す条件**: 期限がある、対象VLANが限定、ストーム制御とSTPの境界を設ける、ゲートウェイの位置を決める

- **典型的な失敗**: 両拠点にGWを置かず片側だけにした結果、同じ拠点内の通信もWANを往復する(トロンボーン)

**※ 用語**: VXLAN = L2の通信をUDPに包み、離れた所へ運ぶ方式 / EVPN = MACやIPの場所を、BGPで教え合う仕組み / ストーム制御 = 全員宛の通信が増えすぎたら、止める機能

## スライド11: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| VLAN一覧 | ID、名前、範囲、GW、制御方針 | 拠点8〜12種類 |
| ネイティブ/未使用 | 専用VLAN、閉塞方針 | 999 / 998+shutdown |
| トランク | 許可VLAN、DTP停止 | 明示+nonegotiate |
| 集約 | LACP、ハッシュ、本数 | active、2本×別モジュール |
| ポート標準設定 | テンプレート化 | PC、電話、AP、カメラの4種 |
| VTP | モード | transparent / off |
| 延伸 | 例外の期限と承認 | 移行3か月に限定 |

**参考規格・資料**

- **IEEE 802.1Q-2022**: VLANとブリッジ
- **IEEE 802.1AX**: リンク集約
- **IEEE 802.1X-2020**: ポート認証
- **Cisco**: Catalyst 9000 Layer 2 / Security設定ガイド
- **CIS Benchmark**: IOS XEの堅牢化項目

**※ 用語**: 802.1X = つなぐ前に、人や端末を確かめる仕組み / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束
