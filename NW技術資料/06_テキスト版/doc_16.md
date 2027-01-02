# 資料16 スタック / SSO・NSF / VSS・StackWise Virtual

論理1台化の方式比較・役割選出・分断対策・NSF・無停止更新

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 12枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: 複数筐体を1台に見せると構成は単純になる。ただし「制御が1つ」である危険も引き受ける

- **3つの方式**: StackWise(アクセス)、StackWise Virtual(コア・DIST)、シャーシ内SV冗長
- **VSSは旧世代**: Catalyst 4500/6500/6800の技術。後継はStackWise Virtual
- **SSOは状態の同期**: 制御部が切り替わっても転送と多くのプロトコル状態を保つ
- **NSF/GRとセット**: 隣のルータに「待ってもらう」仕組み。ないと経路が消える
- **分断が最大の敵**: 両方がActiveになる事態をDADで必ず検知する
- **役割は固定する**: 優先度を明示し、意図した装置をActiveにする

**※ 用語**: SVL = 2台のCatalystを、1台に見せる機能 / SSO = 待機側へ、状態を引き継いで切り替える機能

## スライド3: 3方式の位置づけ: どこを冗長化するかで使い分ける

**要旨**: 同じ「1台に見える」でも、つなぎ方と台数、対象機種が異なる

**StackWise(背面リング)**

【構成図】
- 箱: 9300 #1 Active、9300 #2 Standby、9300 #3 Member
- 線: 9300 #1 Active — 9300 #2 Standby
- 線: 9300 #2 Standby — 9300 #3 Member

**StackWise Virtual(2台)**

【構成図】
- 箱: 9500 #1 Active、9500 #2 Standby
- 線: 9500 #1 Active — 9500 #2 Standby (SVL (10G〜))

**シャーシ内冗長(9400/9600)**

【構成図】
- 箱: SUP-1 Active、SUP-2 Standby、ラインカード群
- 線: SUP-1 Active — SUP-2 Standby
- 線: SUP-2 Standby — ラインカード群

| 方式 | 台数 | 接続 | 主な対象 | 適した場所 |
| --- | --- | --- | --- | --- |
| StackWise | 最大8 | 専用ケーブル | Catalyst 9200/9300 | アクセス、小規模コア |
| StackWise Virtual | 2 | 通常の光・DACポート | 9400/9500/9600、9300X等の一部 | DIST、コア。別ラック・別室も可 |
| SV冗長 | 1筐体にSV2枚 | バックプレーン | 9400/9600 | 大規模アクセス、コア |
| VSS(旧) | 2 | VSL (10G) | 4500/6500/6800 | 更改対象 |

**※ 用語**: SVL = 2台のCatalystを、1台に見せる機能

## スライド4: スタックの役割と選出: 優先度の数値で必ず固定する

**要旨**: Activeが制御を担い、Standbyが状態を複製、残りは転送だけを行う

| 順 | 選出基準 | 設計 |
| --- | --- | --- |
| 1 | 現在のActive(稼働中は交代しない) | 再起動なしに優先度を変えても入れ替わらない |
| 2 | 優先度が最大(1〜15) | #1=15、#2=14、他=1 |
| 3 | 起動の早さ・MACアドレス最小 | 運任せになるため頼らない |

```text
! 特権EXECで実行 (保存は自動)
# switch 1 priority 15
# switch 2 priority 14
# switch 3 renumber 4
!
# show switch
# show switch stack-ports summary
# show redundancy
```

| 設計項目 | 方針 |
| --- | --- |
| 配線 | 必ずリング。1本切れても帯域半減で継続 |
| 台数 | 4〜5台までを目安。多いほど更新時間と障害範囲が増える |
| アップリンク | 別メンバーから2本出し、LACPで束ねる(例 #1と#4) |
| 版数・ライセンス | 全台で同一。混在時は software auto-upgrade を有効化 |
| MACアドレス | stack-mac persistent timer 0 で交代時もMACを変えない(機種の既定を確認) |

- **StackPower**: 電源も共有できる機種では、データとは別の輪で接続する
- **番号の付け替え**: ポート名が変わる。事前に設定を移し替える
- **増設手順**: 電源OFFで接続してから投入する。稼働中のスタックと稼働中の装置を直接つなぐと合併扱いになり、片方が再起動する

**※ 用語**: EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド5: SSOとNSF: 「装置の中」と「隣の装置」の両方で継続させる

**要旨**: SSOは状態の同期、NSF/GRは隣接ルータへの協力依頼。片方だけでは断が残る

【やり取りの図: 登場者 = Active、Standby、隣接ルータ】
1. Active → Standby: 設定・L2状態・FIBを常時同期 (SSO)
2. (Activeの中) 障害発生
3. (Standbyの中) 昇格。ハードウェアは旧FIBで転送を継続
4. Standby → 隣接ルータ: GR: 経路を消さずに待つよう通知
5. 隣接ルータ → Standby: データベース・経路を再送
6. (Standbyの中) 経路を再計算し古い情報を更新

| 冗長モード | Standbyの状態 | 切替時間の目安 |
| --- | --- | --- |
| RPR | 起動途中で待機 | 分単位 |
| SSO | 設定・L2・FIBを同期 | 転送はほぼ継続(1秒未満) |
| SSO + NSF/GR | 上記+経路も維持 | L3も継続 |

- **GRの役割**: 再起動側(Capable)と協力側(Helper)がある。隣接機器がHelperに対応しているか確認
- **NSR**: 隣に頼らず、BGP等の状態自体をStandbyへ複製する方式。事業者接続で有効

- **BFDとの相性**: 攻めたBFDタイマーは切替中に「断」と判定し、GRを無意味にする。SSO環境では検知時間を切替時間より長くする
- **FHRP**: SSO対応版ではHSRPの状態も維持される

**※ 用語**: BFD = 短い間隔で合図を送り、相手の故障を1秒前後で見つける / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式 / SSO = 待機側へ、状態を引き継いで切り替える機能

## スライド6: StackWise Virtualの構造: SVL・DAD・MECの3要素

**要旨**: 2台の9500等を1台に見せ、下位はEtherChannelで両方へ接続する

【構成図】
- 箱: SW1 Active、SW2 Standby、アクセスSW、アクセスSW
- 線: SW1 Active — SW2 Standby (SVL)
- 線: アクセスSW — SW1 Active (MEC)
- 線: アクセスSW — SW2 Standby
- 線: アクセスSW — SW1 Active
- 線: アクセスSW — SW2 Standby (MEC)

- **SVL**: 制御・状態同期・迂回データを運ぶ。同一速度のポートを2本以上、別のモジュールから取る
- **DAD**: SVLが全断したときに、相手が生きているかを確認する専用リンク
- **MEC**: 2台にまたがるEtherChannel。下位から見ると1台なのでSTPのブロックが不要
- **転送は自分のポート優先**: 受けた装置の中の出口を使うため、平常時のSVLは空いている
- **制御部は1つ**: 設定・経路表・管理IPも1つ。片側だけに接続した機器の通信はSVLを通る

| SVL帯域の考え方 | 目安 |
| --- | --- |
| 平常時 | 制御通信と片側接続機器の通信のみ |
| 下位リンク片断時 | 最も太い片側アップリンク1系統分が通る |
| 推奨 | 上位リンク1系統以上の帯域。40G/100G×2本など |

**※ 用語**: SVL = 2台のCatalystを、1台に見せる機能 / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド7: StackWise Virtualの設定例

**要旨**: 設定後の再起動で2台が1台になる。ポート番号が 1/0/x と 2/0/x に変わる

```text
! 両方の装置で実施 (SW2はswitch 2へ番号変更)
stackwise-virtual
 domain 10
!
interface range HundredGigE1/0/25 - 26
 description SVL
 stackwise-virtual link 1
!
interface TwentyFiveGigE1/0/24
 description DAD
 stackwise-virtual dual-active-detection
!
! 特権EXEC
# switch 1 renumber 2          (2台目のみ)
# switch 1 priority 15         (1台目)
# write memory
# reload
```

- **前提条件**: 同一型番、同一版数、同一ライセンス(Network Advantage)。機種ごとの対応表を確認
- **ドメイン番号**: 隣接する別のSVL組と重複させない
- **再起動が必要**: SVLとDADの設定変更は再起動で反映。後から足すと停止が要る
- **確認**: # show stackwise-virtual link # show stackwise-virtual dual-active-detection # show redundancy
- **既存機の変換**: 設定を退避し、IF番号を置換した設定を用意してから切り替える

> **設計**: Ciscoの資料でも、SVLとDADは手動設定で反映に再起動が必要とされている。構築時にDADまで必ず入れる

**※ 用語**: SVL = 2台のCatalystを、1台に見せる機能

## スライド8: 分断(デュアルアクティブ)対策: DADが働くと何が起きるか

**要旨**: SVL全断で両方がActiveになると、同じIP・MAC・ルータIDの装置が2台現れる

【流れ図】
1. **1 SVL全断**: 制御リンクが途絶
2. **2 両方Active**: 同じIP/MACが2台 (強調)
3. **3 DADが検知**: 専用リンクで相手を確認
4. **4 リカバリモード**: 旧Active側が業務ポートを全停止
5. **5 SVL復旧**: 停止側が再起動しStandbyへ

| 検知方法 | 仕組み | 推奨度 |
| --- | --- | --- |
| Fast Hello | 専用の直結リンク。最大4本 | **第一選択** |
| Enhanced PAgP | 隣のスイッチ経由で通知 | 直結できない場合の追加手段 |
| なし | 検知できない | 不可 |

- **配線の分離**: SVLとDADは別の管路・別のモジュールに分ける。同時に切れると検知できない
- **通信への影響**: 下位がMECで両方に接続していれば、片側停止でも通信は残る。片側だけの接続機器は切れる
- **除外ポート**: リカバリ中も残したい管理ポートは exclude 指定
- **復旧手順**: SVLを直す → リカバリ側が自動で再起動 → show redundancy で確認

**※ 用語**: SVL = 2台のCatalystを、1台に見せる機能

## スライド9: VSSからStackWise Virtualへ: 用語と設計の対応

**要旨**: 考え方は同じ。移行時は設定の書き換えとポート番号の対応表が中心作業になる

| 項目 | VSS (6500/6800等) | StackWise Virtual (9000系) |
| --- | --- | --- |
| 装置間リンク | VSL | SVL |
| 仮想化の指定 | switch virtual domain | stackwise-virtual domain |
| 分断検知 | ePAgP、BFD(旧)、Fast Hello、LACP | ePAgP、Fast Hello |
| またがる束 | MEC (Port-channel) | MEC (Port-channel) |
| SV冗長 | クアッドSV SSO | 機種によりクアッドSV RPR等 |
| 機種の状況 | 販売終了。サポート期限を要確認 | 現行 |
| IF番号 | 1/筐体/スロット/ポート | 筐体/スロット/サブ/ポート |

**移行の要点**

- **移行方式**: 並行構築し、L3リンクで新旧をつないで拠点・VLAN単位に移す
- **STPルート**: 移行中は新旧どちらがルートかを明示
- **SVI移行**: 同じGWのIPを新側で有効にし、旧側を停止。Gratuitous ARPで切替
- **設定変換**: QoS(mls qos→MQC)、NetFlow、ACLの書式が異なる。自動変換後に手で確認

> **要確認**: 各機種の販売終了・サポート終了日、9300系でのSVL対応範囲は改定されるため、CiscoのEoL通知と該当版の設定ガイドで確認する

**※ 用語**: SVI = VLANに付ける仮想のIF。interface Vlan10 のこと / NetFlow = だれがどれだけ通信したかの、記録 / BFD = 短い間隔で合図を送り、相手の故障を1秒前後で見つける / SVL = 2台のCatalystを、1台に見せる機能 / SSO = 待機側へ、状態を引き継いで切り替える機能 / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド10: ソフトウェア更新: 論理1台ゆえに停止計画が重要

**要旨**: 通常のインストールは全台再起動。無停止更新は対応条件を満たす場合だけ使う

| 方式 | 対象 | 停止時間の目安 | 条件・注意 |
| --- | --- | --- | --- |
| 通常 (install add activate commit) | 全機種 | 数分〜十数分 | 全メンバーが同時に再起動 |
| xFSU / Extended Fast Software Upgrade | 9300系スタックなど | 30秒未満 | 対応版の組み合わせ、STP・LACP等の条件 |
| ISSU | SVL構成、SV冗長 | ほぼなし(片系ずつ) | 版数間の互換表、機能制約 |
| 切り離し更新 | HSRPの2台独立構成 | 切替1〜3秒 | スタックでは不可。独立構成の利点 |

```text
# install add file flash:cat9k_iosxe.bin
# install activate issu commit
# show install summary
# show issu state detail
```

- **自動の巻き戻し**: activate後にcommitしないと、自動中止タイマー(120分が一般的、版数で確認)で元の版へ戻る。確認が終わってからcommitする
- **事前確認**: 空き容量、設定退避、ROMMON更新の有無、PoE機器の再起動許容
- **検証**: 同型機で事前に実施し、断時間を測る

**※ 用語**: ROMMON = OSが動かないときに出る、最低限の画面 / ISSU = 動かしたまま、OSを更新する方法 / PoE = LANの線で、電気も送ること / SVL = 2台のCatalystを、1台に見せる機能 / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式 / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド11: 方式選択と障害試験

**要旨**: 独立2台・スタック・SVLのどれが適切かを要件から決め、試験で断時間を確かめる

| 条件 | 推奨 |
| --- | --- |
| アクセス、同じラックに2〜5台 | StackWise |
| DIST/コア、同型2台、帯域を使い切りたい | StackWise Virtual |
| 2台を別の版数で運用したい、機種が違う | 独立2台+HSRP+OSPF |
| 1筐体で多ポート、別室設置は不要 | シャーシ+SV冗長 |
| 制御の不具合で全断は許されない | 独立2台(L3冗長) |

| 試験 | 期待値(例) |
| --- | --- |
| Active電源断 | 断1秒未満、Standby昇格 |
| Standby電源断 | 断1秒未満 |
| スタックケーブル1本断 | 影響なし、半リング |
| SVL 1本断 / 全断 | 影響なし / DADが動作 |
| DAD断 | 影響なし、アラーム発報 |
| 手動切替 (redundancy force-switchover) | OSPF隣接が維持 |
| メンバー交換 | 版数・設定が自動でそろう |

**※ 用語**: SVL = 2台のCatalystを、1台に見せる機能 / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式

## スライド12: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 方式 | アクセス / DIST / コア別 | 9300スタック、9500 SVL |
| 役割 | 優先度 | 15 / 14 / 1 |
| SVL | ポート、帯域、管路 | 100G×2、別経路 |
| DAD | 方式、本数 | Fast Hello×2 |
| MEC | 全機器を両系へ | 片側接続は一覧化 |
| NSF/GR | OSPF/BGP、隣接の対応 | nsf ietf、graceful-restart |
| 更新 | 方式、停止許容 | 年1回、30分枠 |

**参考規格・資料**

- **Cisco**: StackWise Virtual White Paper
- **Cisco 216537**: Catalyst 9000 SVLのトラブルシュート
- **Cisco**: High Availability設定ガイド(機種・版数別)
- **RFC 3623 / 4724**: OSPF / BGPのGraceful Restart

**※ 用語**: SVL = 2台のCatalystを、1台に見せる機能
