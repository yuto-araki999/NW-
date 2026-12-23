# セキュリティ事故の一次対応

ウイルスに感染した PC、外からのパスワードの総当たり、知らない人による設定の変更などの事故が起きたときに、ネットワークの担当として最初にすることの練習です。最初の 1 時間でできることは多くありません。けれども、「見つける」「どの端末かを突きとめる」「広がらないように隔離する」「証拠を消さずに残す」「第一報を出す」を落ち着いてできるかどうかで、そのあとの調査と復旧が大きく変わります。そのためには、事故の前の準備（時刻・ログ・記録）が欠かせません。構築のお題 228（準備と訓練）、障害対応のお題 229（229-1〜229-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_セキュリティ事故.xlsx」（Excel、お題ごとのシート）にまとめています。対応の記録は「インシデント対応記録シート.xlsx」（書きこみ用。シートは 使い方・時系列・端末の特定・封じ込め・証拠の一覧・第一報）に書いていきます。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 228 セキュリティ事故の一次対応（準備と訓練） | 本社のルーター・スイッチに、事故にそなえる準備（時刻・ログ・ログインと設定変更の記録・拒否の記録・NetFlow・隔離 VLAN・控え）を入れる。訓練で、MON に見えてきた不審な通信から端末を特定し、隔離・遮断して証拠を残す | ISR（IOS 15）・L3 スイッチ・Catalyst 2960、syslog、NTP、login on-failure、login block-for、archive log config、ACL の log、NetFlow と nfdump、ARP と MAC アドレステーブル、隔離 VLAN | ★★ | 2.5 時間 |
| 229 障害対応 セキュリティ事故 | お題 228 の準備を終えた本社に起きた 5 つの事故の一次対応 | SSH の総当たり、社内のスキャン、知らないユーザーによる設定変更、持ちこまれた DHCP サーバー、隔離したのに止まらない通信 | ★★ | 2 時間 |

## 一次対応の基本

### 流れ

事故の対応は、大きく「検知・初動対応」「報告・公表」「復旧・再発防止」の 3 つに分かれます（IPA「中小企業の情報セキュリティ対策ガイドライン」付録の「インシデント対応の手引き」）。ネットワークの担当がこのお題でするのは、その最初の部分です。

| 順番 | すること | ネットワークの担当が見るもの・使うもの |
| --- | --- | --- |
| 1 見つける | 監視のログ・申告から、いつ・どこで・何が起きているかをつかむ | MON の /var/log/network/ の機器ごとのログ、nfdump（NetFlow）、show logging |
| 2 突きとめる | 通信の送信元のアドレスから、どの端末が・どのスイッチのどのポートにいるかを突きとめる | show ip arp（アドレス → MAC）、show mac address-table address（MAC → ポート）、show interfaces status |
| 3 証拠を残す | 変える前に、いまの状態を時刻つきで残す。ログやカウンターを消さない | show clock、show logging、show ip arp、show mac address-table、show access-lists、show ip cache flow、show ip nat translations、copy running-config flash:、MON のログとフローのファイル |
| 4 封じ込める | 広がらないように端末を隔離し、外との通信を止める | ポートを隔離 VLAN（999）に移す・shutdown、出口の ACL で相手を拒否、vty の access-class |
| 5 第一報 | 5W1H（いつ・どこで・だれが・何を・なぜ・どうした）で、わかっていることとわかっていないことを分けて報告する | インシデント対応記録シートの「第一報」 |

### やってはいけないこと

- **感染が疑われる端末の電源を切らない・再起動しない**：調査（フォレンジック）に使うメモリなどの情報が消えます。ネットワークから切り離して（隔離して）、電源は入れたままにします。PC の調査はセキュリティの担当の仕事です
- **ログやカウンターを消さない**：clear logging・clear access-list counters・clear ip nat translation などは、証拠を残してからにします。ルーターやスイッチを再起動すると、バッファのログも消えます
- **あわてて設定を元にもどさない**：攻撃者が変えた設定は証拠です。いまの設定を控えてから直します（お題 226・227 の手順）
- **ひとりで判断しない**：隔離や遮断で業務が止まることがあります。止める範囲と時刻を、責任者と決めて記録します

### 事故にそなえる準備

事故が起きてから「ログがない」「時刻がずれていて順番がわからない」では、何も調べられません。

| 準備 | 設定 | 何のため |
| --- | --- | --- |
| 時刻をそろえる | clock timezone JST 9 0、ntp server、service timestamps log datetime msec localtime show-timezone | 機器ごとのログを、同じ時計で並べられる |
| ログを集める | logging host（MON）、logging trap informational、logging buffered | 機器が再起動しても、攻撃者が消しても、MON にはログが残る |
| ログインの記録 | login on-failure log、login on-success log | だれが・どこから入ろうとしたか、入ったか |
| ログイン失敗のブロック | login block-for 秒 attempts 回 within 秒、login quiet-mode access-class | 総当たりを止める。管理 LAN からは入れるようにしておく |
| 設定変更の記録 | archive → log config → logging enable・notify syslog contenttype plaintext・hidekeys | だれが・どのコマンドを入れたか（show archive log config all、MON にも届く） |
| 拒否の記録 | ACL の deny に log | 止めた通信の送信元・あて先・ポートが残る |
| 通信の記録 | NetFlow（ip flow ingress、ip flow-export）と MON の nfcapd | 許した通信も、だれが・どこへ・いつ通信したかが残る |
| 隔離の場所 | 隔離 VLAN（999、どこにもつながらない） | ポートの VLAN を変えるだけで、端末をすぐ切り離せる |
| 設定の控え | copy running-config flash:baseline.cfg | あとで変えられたところを見つける（show archive config differences） |

> このラボの値：パスワード（Minato#En4ble・Minato#Adm1n・古いユーザーの admin123 など）、外のアドレス（192.0.2.0/24・198.51.100.0/24・203.0.113.0/24 はドキュメント用のアドレス）、日時はラボ用の値です。不審な通信やスキャン、総当たりは、シミュレーターの「事故の役」が、ふつうの通信と同じ道で起こしています（本物のウイルスではありません）。表示の形は Cisco の技術資料（Login Enhancements、226645 Resolve Intermittent SSH Access Failure）と実機の出力例に合わせてあります。Quiet Mode のあいだの show login の行は確かめられなかったので、（シミュレータ）の注記にしています。

## お題 228 セキュリティ事故の一次対応（準備と訓練）

みなと商事の本社のネットワークは、つながってはいますが、事故にそなえる準備ができていません。ログはどこにも集めておらず、時刻もばらばらです。まず準備を入れ、そのあとで訓練をします。訓練では、準備ができると MON に「何か」が見えてきます。テンプレートは「お題 228 セキュリティ事故の一次対応（準備と訓練）」です。

### 機器と配線

| 機器 | 役割 | アドレス |
| --- | --- | --- |
| EDGE-RTR | インターネットの出口（NAT、外向きの ACL OUT-FILTER） | 外 192.0.2.2/30（ISP）・中 10.228.255.1/30 |
| CORE-SW | L3 スイッチ。VLAN の間のルーティング、サーバーを守る ACL SRV-PROTECT、DHCP サーバー | VLAN 10 10.228.10.1・VLAN 20 10.228.20.1・VLAN 99 10.228.99.1 |
| ACC-SW1・ACC-SW2 | 1 階・2 階のスイッチ（Catalyst 2960） | 管理 10.228.99.11・10.228.99.12 |
| PC1〜PC3 | 1 階の PC（ACC-SW1 の Fa0/1〜Fa0/3） | 10.228.10.11〜10.228.10.13 |
| PC4・PC5 | 2 階の PC（ACC-SW2 の Fa0/1・Fa0/2） | 10.228.10.14・10.228.10.15 |
| SRV | 社内の Web サーバー（Linux） | 10.228.20.10 |
| MON | 監視サーバー（Linux）。syslog（機器ごとのファイル）・NetFlow の受け手（nfcapd、UDP 9995）・NTP | 10.228.99.10 |
| ADMIN-PC | 情報システム部の管理用の PC | 10.228.99.50 |
| ISP・INET-WEB・INET-SRV・INET-PC | インターネット側（ISP のルーターと、外のサーバー・PC） | 198.51.100.10・198.51.100.66・203.0.113.50 |

VLAN は 10（USER）・20（SERVER）・99（MGMT）です。会社の決まりで、外へ出てよいのは Web（80・443）・DNS・ping だけです（EDGE-RTR の OUT-FILTER）。パスワード（ラボ用の値）：enable secret は Minato#En4ble、netadmin は Minato#Adm1n。

### 要件

- 4 台（EDGE-RTR・CORE-SW・ACC-SW1・ACC-SW2）の時刻を日本時間にして、MON（10.228.99.10）に NTP で合わせる。ログの時刻は日本時間でミリ秒まで
- 4 台のログ（informational 以上）を MON に送る。機器の中にも 64000 バイト残す
- ログインの成功と失敗を記録する。60 秒に 5 回失敗したら 120 秒ログインを止める（管理 LAN 10.228.99.0/24 からは止めない）
- だれがどのコマンドを入れたかを記録し、MON にも送る（パスワードは隠す）
- vty（SSH）は管理 LAN からだけ
- EDGE-RTR の OUT-FILTER と CORE-SW の SRV-PROTECT で、拒否した通信を記録する
- CORE-SW で、利用者の VLAN 10 から入ってくる通信を NetFlow（version 9）で MON の UDP 9995 に送る
- ACC-SW1・ACC-SW2 に隔離用の VLAN 999（QUARANTINE）を作る。どこにもつなげない（トランクにも通さない）
- 準備ができたら write memory して、設定の控えを flash:baseline.cfg に取る

### 進める順番

1. **いまを見る**：MON で ls /var/log/network/（何もない）、EDGE-RTR で show clock（UTC）、show access-lists OUT-FILTER（最後の deny に log がない）
2. **準備を入れる**：4 台に上の要件の設定を入れる。OUT-FILTER と SRV-PROTECT は、最後の deny 行を番号を付けて入れかえる（`no 70` → `70 deny ip any any log`）
3. **準備を確かめる**：show clock（JST）・show ntp associations（*~10.228.99.10）・show login・show archive log config all、MON の /var/log/network/ に 4 つのファイル
4. **訓練：見つける**：1〜2 分待って、MON で grep OUT-FILTER /var/log/network/edge-rtr.log と nfdump -R /var/cache/nfdump -s srcip/flows。何が・どこから・どこへ・どのくらいの間隔か
5. **訓練：突きとめる**：送信元のアドレスから、CORE-SW の show ip arp → show mac address-table address → ACC-SW の show mac address-table address → ポートの説明
6. **訓練：証拠を残す**：変える前に、show clock と、ログ・NAT の表・ACL・ARP・NetFlow のキャッシュを残す。MON ではログとフローをファイルにコピーする
7. **訓練：封じ込める**：端末のポートを VLAN 999 に移す（電源は切らない）。EDGE-RTR の OUT-FILTER のいちばん上に、相手のアドレスを拒否する行を入れる（ほかの PC が同じ相手に通信しても止まる）
8. **訓練：確かめる**：1 分待っても、その端末からのログやフローが増えない。ほかの PC はインターネットとサーバーを使える
9. **第一報**：インシデント対応記録シートに時系列・特定・封じ込め・証拠を書き、「第一報」を書く

### つまずきやすい点

- ACL の行は、番号なしで足すといちばん下に入る。`deny ip any any log` を番号なしで入れると、log のない `deny ip any any` の下に入って、記録されない（先に古い行が一致する）
- show ip arp は CORE-SW（利用者のゲートウェイ）で見る。アクセススイッチにはない
- MAC アドレスのテーブルは、トランクのポート（CORE-SW の Gi1/0/2 など）にも出る。トランクに出たら、その先のスイッチで同じ MAC を引く
- ポートの説明（description）は、ずれていることがある（お題 229-5）。最後は MAC アドレスで確かめる
- 隔離 VLAN にゲートウェイ（SVI）を作ったり、トランクに通したりしない。どこにもつながらないから隔離になる
- 出口の ACL で拒否しても、許している 443 番などで通信していることがある（NetFlow で見る）
- 証拠を残す前に clear コマンドや再起動をしない。ログのバッファは再起動で消える

### 考えてみよう

答えは「解答例」タブのお題 228 の最後にあります。

1. 感染した PC のポートを、shutdown ではなく隔離 VLAN に移すのはなぜですか。shutdown のほうがよいのはどんなときですか。
2. 訓練の PC3 は、4444 番は止められていましたが、443 番では外の相手につながっていました。準備のどれがなかったら、443 番の通信に気づけなかったでしょうか。
3. 時刻をそろえていないと、何に困りますか。MON の時刻がずれていたら、どうなりますか。
4. 第一報で「わかっていないこと」を書くのはなぜですか。

### 変更課題

訓練のあと、セキュリティの担当から「外の情報（脅威情報）で、198.51.100.66・198.51.100.77・203.0.113.50 の 3 つのアドレスが危ないと知らされた。全社で、こちらから出ていく通信も、向こうから入ってくる通信も止めて、記録してほしい」と依頼がありました。

- EDGE-RTR に、3 つのアドレスをまとめて拒否する設定を入れる。外向きは OUT-FILTER のいちばん上（番号を付けて）、内向きは外側のインターフェース（Gi0/0）の in に新しい ACL（INET-IN）
- 入れる前に、自分で書いた変更をレビューする（お題 226）。内向きの ACL は、最後に何を許さないと、社内からの Web の帰りの通信まで止めてしまうか
- 確かめ方：INET-PC（203.0.113.50）から 192.0.2.2 への ping と ssh が届かず、EDGE-RTR に拒否のログが出る。PC1 から INET-WEB（198.51.100.10）の Web はそのまま見える

### 確かめる項目

確かめる項目は「試験項目一覧\_セキュリティ事故.xlsx」の「お題 228」シートにあります。

## お題 229 障害対応 セキュリティ事故

お題 228 の準備を終えた本社で起きた事故です。テンプレートは「お題 229-N …（障害あり）」です。申告だけを手がかりに、一次対応（見つける・突きとめる・証拠を残す・封じ込める・第一報）をしてください。障害対応の進め方と報告書のひな形は はじめに タブに、対応の記録はインシデント対応記録シートにあります。

事故の対応では、MON の機器ごとのログ（/var/log/network/）と NetFlow（nfdump）、機器の show logging・show archive log config all・show ip arp・show mac address-table が大きな手がかりになります。パスワードはお題 228 と同じです（netadmin／Minato#Adm1n、enable secret は Minato#En4ble）。

### 229-1 EDGE-RTR へのログイン失敗が止まらない

> 申告（監視の担当）：15 分ほど前から、EDGE-RTR の %SEC_LOGIN-4-LOGIN_FAILED が 1 分に 10 件くらい MON に届いている。ユーザー名は admin や root。いまも続いている。EDGE-RTR は先月入れ替えたばかりで、お題 228 の準備のうち、vty の接続元の制限とログイン失敗のブロックだけ、まだ入れていない。

ヒント：まず「入られたかどうか」を確かめる（LOGIN_SUCCESS はあるか、show users にだれがいるか）。送信元はどこか。vty の access-class と login block-for。

### 229-2 サーバーへの通信の拒否ログが急に増えた

> 申告（監視の担当）：10 分ほど前から、CORE-SW の %SEC-6-IPACCESSLOGP（list SRV-PROTECT denied）が急に増えた。あて先はサーバーの VLAN（10.228.20.0/24）のいろいろなアドレスとポート。いまも続いている。利用者からの問い合わせはない。

ヒント：送信元は 1 つか。あて先のポートの並び方は。CORE-SW の show ip arp → show mac address-table address → アクセススイッチ。

### 229-3 EDGE-RTR の設定が知らないユーザーで変えられた

> 申告（監視の担当）：数分前、EDGE-RTR から、User:admin の設定変更のログ（%PARSER-5-CFGLOG_LOGGEDCMD）がいくつか届いた。そのあと、EDGE-RTR のログが MON に届かなくなった。情報システム部の人は、だれも EDGE-RTR をさわっていない。admin は前の業者が使っていた古いユーザー。

ヒント：いまも入っているか（show users）。何を変えたか（show archive log config all、show archive config differences flash:baseline.cfg system:running-config）。どこから・どうやって入ったか（show logging | include LOGIN）。直す前に控える。

### 229-4 2 階の PC だけインターネットにも社内にもつながらない

> 申告（2 階の利用者）：けさから、PC4 がインターネットにも社内のサーバーにもつながらない。PC5 は使える。PC4 は DHCP でアドレスをもらっている（社内の DHCP サーバーは CORE-SW）。2 階では、きのう来客があった。

ヒント：PC4 の ipconfig /all（IPv4 Address・DHCP Server）。その DHCP サーバーの MAC は（ping してから arp -a）。ACC-SW2 の show mac address-table address。DHCP snooping。

### 229-5 感染した PC を隔離したのに、外への不審な通信が止まらない

> 申告（セキュリティの担当）：MON に、10.228.10.13 から 198.51.100.66 の 4444 番への拒否ログが 1 分ごとに出ていた。10.228.10.13 は PC3 と台帳にあったので、ACC-SW1 の Fa0/3（説明 PC3）を隔離 VLAN 999 に移した。ところが、そのあとも同じログが 1 分ごとに出ている。PC3 はノート PC で、席は決まっていない。

ヒント：ACC-SW1 の Fa0/3 にいま何がつながっているか（show interfaces status・show mac address-table interface）。10.228.10.13 の MAC はどこにいるか。

### 直したあとの確認

申告ごとの確認（5 件）は「試験項目一覧\_セキュリティ事故.xlsx」の「お題 229」シートにあります。
