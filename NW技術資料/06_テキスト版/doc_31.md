# 資料31 IP SLA

疑似通信による監視・track連動・経路切替・品質測定・しきい値設計

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 12枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: IP SLAは「装置から疑似的な通信を出して測る」機能。経路切替と品質監視の両方に使う

- **測るものを選ぶ**: 到達性=icmp-echo、音声品質=udp-jitter、アプリ=tcp/http
- **trackが接着剤**: IP SLAの結果を、静的経路・HSRP・PBRに伝える
- **監視先が設計の要**: 「何が落ちたら切り替えるか」で宛先が決まる
- **監視経路を固定する**: 切替後に別回線経由で成功すると、振動が起きる
- **遅延を入れる**: 断10秒・復帰60秒で一時的な欠落を無視する
- **BFDと使い分け**: 相手が対応していればBFD、対応していなければIP SLA

**※ 用語**: BFD = 短い間隔で合図を送り、相手の故障を1秒前後で見つける / PBR = 宛先ではなく、送信元などの条件で道を決めること / IP SLA = 機器が自分で、到達性や遅れを測る機能 / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式

## スライド3: 仕組み: 送信側(センダ)と応答側(レスポンダ)

**要旨**: ICMPやTCPは相手を選ばない。ジッタ測定は相手側にもCisco機器の応答機能が必要

【構成図】
- 箱: 拠点ルータ (送信側)、WAN、DCルータ (応答側)
- 線: 拠点ルータ (送信側) → WAN (疑似パケット)
- 線: WAN → DCルータ (応答側)

| 種類 | 測定内容 | 応答側 | 用途 |
| --- | --- | --- | --- |
| icmp-echo | 往復時間、到達性 | 不要 | 経路切替の監視 |
| icmp-jitter | 往復・片道の揺らぎ(簡易) | 不要 | 他社機器相手の品質 |
| udp-jitter | 遅延・ジッタ・損失・MOS | **必要** | 音声・映像の品質 |
| udp-echo | UDPの往復 | 推奨 | UDPアプリ |
| tcp-connect | 接続確立時間 | 不要(任意ポート) | サーバの待受確認 |
| http | 名前解決・接続・応答時間 | 不要 | Webの体感 |
| dns / dhcp | 応答時間 | 不要 | 基盤サービス監視 |

- **負荷**: 1件ごとは軽いが、数百件の同時実行はCPUに影響する。開始時刻をずらす
- **ライセンス**: 機種により使える種類が異なる。Catalystの一部は応答側と一部の種類のみ
- **応答機能の安全性**: ip sla responder はUDP1967で待ち受ける。送信元をACLで制限

**※ 用語**: ジッタ = 遅れのばらつき。音声が途切れる原因

## スライド4: 基本設定: 主回線の監視とデフォルト経路の切替

**要旨**: 「監視 → track → 経路」の3段で構成する

```text
ip sla 1
 icmp-echo 198.51.100.1 source-interface Gi0/0/0
 threshold 500
 timeout 1000
 frequency 5
ip sla schedule 1 life forever start-time now
!
track 1 ip sla 1 reachability
 delay down 10 up 60
!
! 監視先への経路を主回線に固定
ip route 198.51.100.1 255.255.255.255 Gi0/0/0 203.0.113.1
!
ip route 0.0.0.0 0.0.0.0 Gi0/0/0 203.0.113.1 track 1
ip route 0.0.0.0 0.0.0.0 Gi0/0/1 192.0.2.1 250
```

- **threshold ≤ timeout ≤ frequency**: この大小関係を守る。単位は前2つがms、frequencyは秒
- **reachability と state**: reachabilityはしきい値超過でも到達すればUp。stateは超過もDownとみなす
- **検知時間**: 最悪で frequency 5秒+down 10秒=約15秒。要件が1秒ならBFDを使う
- **固定経路**: これがないと、副回線に切り替わった後に副回線経由でpingが成功し、主回線へ戻って再び失敗する

**※ 用語**: BFD = 短い間隔で合図を送り、相手の故障を1秒前後で見つける

## スライド5: 監視先の選び方: 「どこまで」を主回線の責任範囲とするか

**要旨**: 近すぎると見逃し、遠すぎると無関係な障害で切り替わる

【構成図】
- 箱: 拠点、① 事業者GW、② 網の中、③ DC側ルータ、④ サーバ
- 線: 拠点 — ① 事業者GW
- 線: ① 事業者GW — ② 網の中
- 線: ② 網の中 — ③ DC側ルータ
- 線: ③ DC側ルータ — ④ サーバ

| 監視先 | 見つかる障害 | 見逃す・誤る | 適否 |
| --- | --- | --- | --- |
| ① 事業者GW | アクセス回線断 | 網の奥の障害を見逃す | 補助 |
| ② 網内の公開アドレス | 網の入口まで | 応答停止・ICMP制限で誤検知 | 複数組み合わせ |
| ③ 対向ルータのLoopback | 回線全体 | DC側ルータの保守で切替 | **閉域網の標準** |
| ④ 業務サーバ | アプリまで | サーバ再起動で回線が切り替わる | 不適 |
| 公共DNS (8.8.8.8等) | インターネット到達 | 1社の障害・制限の影響 | 2社以上をORで |

> **設計**: インターネット回線では「異なる事業者の2宛先」を監視し、**両方とも失敗したときだけ**断とみなす。1つだけの監視は、監視先側の都合で全拠点が一斉に切り替わる事故につながる

## スライド6: 複合条件: trackリストで誤検知を減らす

**要旨**: 複数の監視をAND/OR/重みで組み合わせる

```text
ip sla 1
 icmp-echo 198.51.100.1 source-interface Gi0/0/0
 frequency 5
ip sla 2
 icmp-echo 192.0.2.53 source-interface Gi0/0/0
 frequency 5
ip sla schedule 1 life forever start-time now
ip sla schedule 2 life forever start-time now
!
track 1 ip sla 1 reachability
track 2 ip sla 2 reachability
track 3 interface Gi0/0/0 line-protocol
!
! どちらか成功なら回線は正常 (OR)
track 10 list boolean or
 object 1
 object 2
! かつ リンクが上がっている (AND)
track 20 list boolean and
 object 10
 object 3
 delay down 10 up 60
```

| 組み合わせ | 判定 | 使う場面 |
| --- | --- | --- |
| or | どれか1つ正常ならUp | 監視先の冗長 |
| and | 全部正常でUp | 回線とサービスの両方が必要 |
| threshold weight | 重みの合計で判定 | 「3本中2本」などの多数決 |
| threshold percentage | 割合で判定 | 拠点の一定数が正常か |
| not | 逆転 | 予備回線の監視を主回線断時のみ |

- **適用先**: 静的経路(track 20)、HSRP(standby track 20 decrement 20)、PBR(verify-availability … track 20)、EEM(イベントで通知・コマンド実行)

**※ 用語**: PBR = 宛先ではなく、送信元などの条件で道を決めること / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式

## スライド7: 音声・映像の品質測定: udp-jitterとMOS

**要旨**: 苦情が来る前に、時間帯別の品質低下を数字で把握する

```text
! 応答側 (DC)
ip sla responder
!
! 送信側 (拠点) G.711相当
ip sla 100
 udp-jitter 10.255.0.1 16400 codec g711ulaw
   codec-numpackets 1000 source-ip 10.255.20.1
 tos 184
 frequency 60
 tag SITE20-VOICE
ip sla schedule 100 life forever start-time now
!
# show ip sla statistics 100
```

| 指標 | 良好 | 注意 | 対策の方向 |
| --- | --- | --- | --- |
| 片道遅延 | 150ms以下 | 〜400ms | 経路、キュー |
| ジッタ | 30ms以下 | 30ms超 | 優先制御 |
| 損失 | 1%以下 | 1〜3% | 帯域、ポリサー |
| MOS | 4.0以上 | 3.6未満で不満 | 上記を総合 |

- **tos 184**: DSCP EF (46)を10進のToS値で表したもの(46×4=184)。実際の音声と同じ優先度で測らないと意味がない
- **負荷の計算**: G.711は1秒50パケット。ヘッダ込みで片方向約80〜90kbps。1000パケット=20秒分
- **複数クラスで測る**: EF(音声)、AF31(業務)、既定の3本を並行して測ると、QoSの効果が見える
- **時刻同期**: 片道遅延の測定にはNTPの精度が必要。ミリ秒以下の差は信用しない

**※ 用語**: ポリサー = 決めた速さを超えた分を、その場で捨てる / DSCP = 優先度を表す、IPの見出しの印 / ジッタ = 遅れのばらつき。音声が途切れる原因

## スライド8: アプリ視点の監視: tcp-connect・http・dns

**要旨**: 「ネットワークは正常」を裏付ける材料として、拠点側から測っておく

```text
ip sla 200
 tcp-connect 10.1.10.20 443 control disable
 frequency 60
 tag ERP-443
!
ip sla 210
 dns app.example.jp name-server 10.1.1.53
 frequency 60
!
ip sla 220
 http get http://intranet.example.jp/health
   name-server 10.1.1.53
 frequency 300
!
ip sla group schedule 1 200-220
   schedule-period 60 frequency 60
   start-time now life forever
```

- **control disable**: 相手がCiscoの応答機能でない場合に必須。忘れると必ず失敗する
- **HTTPS**: httpの種類は版数によりHTTPSに対応しないことがある。その場合はtcp-connect 443で代用
- **グループ実行**: 同時に動かさず、期間内で分散して開始する
- **何が分かるか**: tcp-connectの時間はほぼRTT。icmpと差があればサーバやFWの処理が遅い
- **監視ツールとの役割**: 多数のURL監視はツールで。IP SLAは「その拠点のルータから見た値」に価値がある

**※ 用語**: RTT = 送ってから返事が戻るまでの往復の時間 / IP SLA = 機器が自分で、到達性や遅れを測る機能

## スライド9: しきい値と通知: 数値の逸脱を自動で知らせる

**要旨**: 平常値を1〜2週間測ってからしきい値を決める。最初から厳しくしない

【流れ図】
1. **1 基準測定**: 1〜2週間、時間帯別の値を記録
2. **2 しきい値**: 95パーセンタイルの1.5倍などで仮設定
3. **3 連続回数**: 3回連続で通知。単発は無視 (強調)
4. **4 通知**: SNMP Trap / syslog
5. **5 見直し**: 四半期ごと。回線変更時は再測定

```text
ip sla reaction-configuration 100 react rtt
  threshold-value 100 80 threshold-type consecutive 3
  action-type trapOnly
ip sla reaction-configuration 100 react packetLossSD
  threshold-value 10 5 threshold-type immediate
  action-type trapOnly
ip sla logging traps
snmp-server enable traps ipsla
!
ip sla 100
 history hours-of-statistics-kept 24
```

- **上限と下限**: 100 80 は「100msで発報、80msで解除」。差を付けて鳴り続けを防ぐ
- **収集**: CISCO-RTTMON-MIBをSNMPで取得し、グラフ化する
- **SLA報告**: 事業者の保証値(網内遅延、稼働率)と同じ条件で測っておくと、障害申告の根拠になる

**※ 用語**: SLA = 事業者が約束する品質と、守れないときの扱い

## スライド10: BFD・Helloとの使い分けと限界

**要旨**: 検知の速さ・相手の対応・見える範囲で選ぶ。併用も有効

| 観点 | IP SLA | BFD | プロトコルのHello |
| --- | --- | --- | --- |
| 検知時間 | 5〜30秒 | 0.3〜5秒 | 3〜180秒 |
| 相手の対応 | 不要(ICMP/TCP) | **必要** | 必要 |
| 見える範囲 | 任意の宛先まで | 隣(またはマルチホップ) | 隣 |
| 品質の測定 | 遅延・ジッタ・損失 | 不可 | 不可 |
| CPU負荷 | 中(種類と頻度次第) | 低〜中 | 低 |
| 主な用途 | 静的経路、インターネット回線、品質報告 | OSPF/BGPの高速切替 | 標準の生存確認 |

- **静的経路+BFD**: 対向がルータなら、IP SLAより速く確実
- **SD-WAN**: 品質測定と切替が標準機能。IP SLAでの作り込みは不要になる
- **限界1**: 片方の装置だけが切り替わる。対向側も同じ判断をしないと戻りが旧回線へ
- **限界2**: ICMPの優先度が低く、装置が混んでいるだけで失敗と判定される

> **注意**: 対向側の戻り経路を必ずセットで設計する。拠点だけが副回線に切り替わり、DC側が主回線へ返し続ける「行きだけ切替」は、静的経路+IP SLA構成で最も多い失敗

**※ 用語**: ジッタ = 遅れのばらつき。音声が途切れる原因 / BFD = 短い間隔で合図を送り、相手の故障を1秒前後で見つける / IP SLA = 機器が自分で、到達性や遅れを測る機能

## スライド11: 確認コマンド・試験・よくある失敗

**要旨**: 設定後は「監視先を止める」試験で、切替と復帰の両方を見る

| コマンド | 見るところ |
| --- | --- |
| show ip sla summary | 種類、状態(*=動作中)、最終結果 |
| show ip sla statistics 1 | 成功・失敗回数、直近のRTT |
| show ip sla configuration 1 | 実際に入っている値、開始状態 |
| show track brief | Up/Down、最終変化時刻 |
| show ip route track-table | 経路とtrackの対応 |
| debug ip sla trace 1 | 失敗理由(本番は短時間だけ) |

| 失敗 | 原因 |
| --- | --- |
| ずっとDown | schedule忘れ、送信元IFのIPが相手に届かない |
| 切替後に振動 | 監視先への固定経路がない |
| pingは成功するのに失敗判定 | timeoutが短い、stateで判定している |
| 設定を変更できない | 動作中は編集不可。no ip sla schedule → 変更 → 再開始 |
| 再起動後に動かない | life foreverでない、start-time未指定 |
| 対向側が切り替わらない | 戻り経路の未設計 |

> **設計**: 試験は4通り: ①リンク断 ②リンクは生きたまま監視先だけ停止 ③片方の監視先だけ停止(切り替わらないこと) ④復帰時に揺れないこと

**※ 用語**: RTT = 送ってから返事が戻るまでの往復の時間

## スライド12: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 目的 | 切替か品質測定か | 切替=icmp、品質=udp-jitter |
| 監視先 | 数、所有者、許可 | 2社の2宛先をOR |
| 固定経路 | 監視先を主回線に固定 | /32の静的経路 |
| タイマー | 頻度、断・復帰の遅延 | 5秒 / 10秒 / 60秒 |
| 戻り側 | 対向の切替方法 | 同じ仕組みを両側に |
| 優先度 | ToS値 | 音声=184 |
| 通知 | しきい値、連続回数 | 3回連続、解除値を別に |

**参考規格・資料**

- **Cisco**: IP SLAs設定ガイド(IOS XE)
- **Cisco**: Enhanced Object Tracking
- **ITU-T G.107 / G.114**: 音声品質(Eモデル) / 遅延指針
- **CISCO-RTTMON-MIB**: SNMPでの取得項目
