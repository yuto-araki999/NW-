# 設定のレビュー（まちがい探し）

ほかの人が作った設定（業者・前の担当者）や、自分で書いた変更を、入れる前・引きわたしを受ける前に読んで確かめる練習です。つながっていても、危ないところや決まりとちがうところが残っていることはよくあります。見るところ（チェックリスト）と、直すときの安全な道具（控え・保険・差分・戻し方）を身につけます。構築のお題 226、障害対応のお題 227（227-1〜227-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_設定のレビュー.xlsx」（Excel、お題ごとのシート）にまとめています。見つけたことは「レビュー記録シート.xlsx」（書きこみ用。シートは 使い方・チェックリスト・レビュー記録・直す設定・作業の記録）に書いていきます。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 226 設定のレビュー（新宿支店の業者の設定） | 業者が作った新宿支店のルーター 1 台・スイッチ 2 台の設定を、社内の決まりと見比べてまちがいを見つけ、重さを付けて、安全な手順で直す | ISR（IOS 15）・Catalyst 2960、vty と SSH、パスワード、SNMP、syslog・NTP、ACL の順番、トランクと DTP、STP のルート、BPDU ガード、show archive config differences、reload in、configure replace | ★★ | 2.5 時間 |
| 227 障害対応 レビューしないで入れた変更のトラブル | お題 226 を直したあとの支店に入れた 5 つの障害を直す | trunk allowed vlan、standard ACL の wildcard、ACL の順番、保存わすれ、BPDU ガード | ★★ | 2 時間 |

## レビューの基本

### 見るところ（チェックリスト）

設定は「動くかどうか」だけでなく、「決まりに合っているか」「危なくないか」「あとの人が読んでわかるか」で見ます。上から順に見ていくと、見落としが減ります。

| 観点 | 見ること | よくあるまちがい |
| --- | --- | --- |
| 管理のアクセス | vty は SSH だけか（transport input ssh）。入れる相手を絞っているか（access-class）。さわらないと切れるか（exec-timeout） | telnet が残っている・どこからでも入れる・exec-timeout 0 0（ずっと切れない） |
| パスワード | enable secret を使っているか。ユーザーは username … secret か。平文で残っていないか（service password-encryption） | enable password（平文）・username … password 0・全部の機器で同じパスワード（cisco など） |
| 管理のサービス | SNMP は読み取りだけ（RO）で、相手を ACL で絞っているか。使わないサービス（ip http server）は止めているか | SNMP の public・RW（書きこみもできる）・Web 画面が開いたまま |
| ログと時刻 | ログを集めるサーバーに送っているか（logging host）。時刻は日本時間か（clock timezone）、NTP で合わせているか。ログの時刻に日本時間とミリ秒が付くか | ログを送っていない・時刻が UTC のまま・機器ごとに時計がずれている |
| ポート | 使っていないポートは止めて、使わない VLAN に入れているか。説明（description）は正しいか | 空きポートが VLAN 1 で有効・コピーしたままの説明 |
| トランク | mode trunk で、DTP を止めているか（nonegotiate）。通す VLAN を書いているか（allowed vlan） | dynamic desirable・auto（相手まかせ）・全部の VLAN を通す |
| STP | ルートは、決めたスイッチ（コアに近いほう）か。PC のポートは portfast と bpduguard か | 別のスイッチの設定をコピーして、2 台目もルートの優先度（4096）になっている・bpduguard がない |
| ACL | 上から順に見て、最初に一致した行で決まる。permit ip any any より下の行は効かない。standard ACL は「アドレス wildcard」で書く | deny が permit any any の下・wildcard のところにサブネットマスク |
| バナー | ログインの前に警告（不正アクセスの禁止）が出るか | バナーなし |

### 重さ（重要度）

見つけたものには重さを付けて、直す順番を決めます。

| 重さ | 目安 | 例 |
| --- | --- | --- |
| 高 | すぐ直す。外から入られる・情報がもれる・ネットワークが止まるおそれ | SNMP public の RW、利用者から管理に入れる、telnet と共通パスワード、STP のルートがちがう |
| 中 | 計画して直す。すぐには困らないが、事故のときに困る・調べられない | ログを送っていない、時刻がずれている、exec-timeout 0 0、BPDU ガードがない |
| 低 | 次の作業のときに直す。読みやすさ・管理のしやすさ | 説明のまちがい、バナーがない |

### 安全に直す道具

本番の機器を直すときは、「直す前の控え」「入れなくなったときの保険」「何を変えたかの確認」「戻し方」を先に用意します。

| コマンド | 何をする |
| --- | --- |
| copy running-config flash:名前 | いまの設定を、機器のフラッシュに控えとして保存する（Destination filename はそのまま Enter） |
| reload in 分 | 指定した分のあとに再起動する予約。再起動すると保存した設定（startup-config）で起動するので、直している途中で入れなくなっても、時間がくれば元にもどる。System configuration has been modified. Save? と聞かれたら no（保存すると、もどる先が今の設定になる）。Proceed with reload? [confirm] は Enter |
| show reload | 予約の残り時間 |
| reload cancel | 予約の取り消し（*** --- SHUTDOWN ABORTED --- と出る） |
| show archive config differences ファイル1 ファイル2 | 2 つの設定のちがい。+ はファイル2 だけにある行（足した）、- はファイル1 だけにある行（消した）。引数なしは保存した設定といまの設定のちがい |
| configure replace ファイル [list] [force] | いまの設定を、ファイルの設定にまるごと置きかえる（差分だけを入れたり消したりする）。list で入れたコマンドを表示、force で確認を聞かない |
| write memory | いまの設定を保存する（最後に） |

直す手順は、次の形が基本です。

```
copy running-config flash:pre-review.cfg       （控え）
reload in 15                                   （保険。Save? は no、confirm は Enter）
configure terminal
 …（直す設定）…
end
（別の画面を開いて、新しいユーザーで SSH できるのを確かめる）
show archive config differences flash:pre-review.cfg system:running-config   （変えたところ）
reload cancel                                  （うまくいったら保険を取り消す）
write memory                                   （保存）
```

> このラボの値：パスワードの値（Minato#En4ble・Minato#Adm1n・業者の Sj#2026・Admin#26・cisco）とハッシュ、日時はラボ用の値です。コマンドと表示の形は、Cisco の技術資料（Contextual Configuration Diff Utility、Configuration Replace and Configuration Rollback、reload コマンド）に合わせてあります。ACL の順番が変わったときの表示（!The following order-dependent line(s) were re-ordered）で、どの行が出るかはシミュレーターの近い形です。

## お題 226 設定のレビュー（新宿支店の業者の設定）

みなと商事は新宿支店を開きます。工事業者が、支店のルーター（SJ-RTR）とスイッチ 2 台（1 階の SJ-SW1・2 階の SJ-SW2）を設定し、本社とつながるところまでできました。引きわたしを受ける前に、社内の決まりに合っているか、危ないところがないかをレビューして、直します。テンプレートは「お題 226 設定のレビュー（新宿支店の業者の設定）」です。

### 機器と配線

| 機器 | 役割 | アドレス |
| --- | --- | --- |
| HQ-RTR | 本社のルーター（今回はさわらない） | 支店へ 10.226.255.1/30・本社の管理 LAN 10.226.100.1 |
| ADMIN-PC | 本社の管理用の PC（情報システム部） | 10.226.100.50 |
| MON | 本社の監視サーバー（Linux）。syslog・SNMP のマネージャー・NTP・監視の Web 画面 | 10.226.100.10 |
| SJ-RTR | 支店のルーター（IOS 15）。Gi0/1 にサブインターフェース（VLAN 10・99） | 本社へ 10.226.255.2/30・VLAN 10 10.226.10.1・VLAN 99 10.226.99.1 |
| SJ-SW1 | 1 階のスイッチ（Catalyst 2960）。Gi0/1 は SJ-RTR、Gi0/2 は SJ-SW2 | 管理（VLAN 99）10.226.99.11 |
| SJ-SW2 | 2 階のスイッチ（Catalyst 2960）。Gi0/1 は SJ-SW1 | 10.226.99.12 |
| PC1・PC2 | 1 階の利用者の PC（SJ-SW1 の Fa0/1・Fa0/2） | 10.226.10.11・10.226.10.12 |
| PC3 | 2 階の利用者の PC（SJ-SW2 の Fa0/1） | 10.226.10.13 |
| PC4 | 会議室の PC（SJ-SW1 の Fa0/5）。変更課題で使う | 10.226.40.14（GW 10.226.40.1） |

VLAN は 10（USER、利用者）・99（MGMT、機器の管理）です。

業者からの引きつぎ（ラボ用の値）：SJ-RTR はユーザー admin／パスワード Admin#26（SSH・telnet）。スイッチは telnet のパスワード cisco。enable はどれも Sj#2026。

### 社内の決まり

- 管理は SSH だけ。入れるのは本社の管理 LAN（10.226.100.0/24）からだけ。10 分さわらなければ切る
- ユーザーは netadmin（privilege 15、パスワード Minato#Adm1n）。enable は enable secret（Minato#En4ble）。設定の中にパスワードを平文で残さない（service password-encryption）。業者のユーザーとパスワードは引きわたしのときに消す
- SNMP は読み取りだけ（RO）。コミュニティは MINATO-RO で、MON（10.226.100.10）からだけ
- 使わないサービス（ip http server）は止める
- ログは MON に送る（logging host 10.226.100.10、logging trap informational）。時刻は日本時間（clock timezone JST 9 0）で、MON に NTP で合わせる。ログの時刻は日本時間でミリ秒まで（service timestamps log datetime msec localtime show-timezone）
- ログインの前のバナー（banner motd）：Authorized access only. All activity is logged.
- スイッチ：使っていないポートは VLAN 999（UNUSED）に入れて shutdown、説明は UNUSED。トランクは mode trunk と nonegotiate で、通す VLAN を書く（10・99）。STP のルートは 1 階の SJ-SW1（優先度 4096）。PC のポートは portfast と bpduguard
- 利用者の VLAN（10）から管理の VLAN（99）には入れない（SJ-RTR の ACL USER-IN）

### 進める順番

1. **読む**：3 台の show running-config を、上の決まりと見比べて、レビュー記録シートの「チェックリスト」で機器ごとに「合っている・ちがう」を選ぶ。ちがうところは「レビュー記録」に 1 行ずつ書く（機器・場所・いまの設定・何がいけないか・重さ・直し方）
2. **動かして確かめる**：読んで見つけたことが、本当に起きるかを確かめる（例：PC1 から ping 10.226.99.11・telnet 10.226.99.11・curl http://10.226.10.1、MON から snmpwalk -v2c -c public 10.226.255.2 sysName、SJ-SW1 で show spanning-tree vlan 10・show interfaces trunk・show access-lists は SJ-RTR）
3. **直す設定を書く**：機器ごとに、入れる設定を「直す設定」シートに書き出す。順番も決める（SJ-RTR → SJ-SW2 → SJ-SW1。トランクは下の「つまずきやすい点」）
4. **直す（1 台ずつ）**：ADMIN-PC から入り、控え → 保険（reload in 15）→ 直す → 別の画面（MON の ssh）で netadmin で入れるのを確かめる → show archive config differences → reload cancel → write memory。「作業の記録」シートに時刻と結果を書く
5. **直したあとの確かめ**：PC1 から管理 VLAN に届かない・ルーターの Web 画面が見えない、ADMIN-PC から SSH だけで入れる（telnet は入れない）、MON から snmpwalk -v2c -c MINATO-RO で読める（public は答えない）、MON の /var/log/network/ に機器ごとのファイルができる、show ntp associations で MON に合っている、PC1〜PC3 から本社（MON）に届く
6. **報告**：レビュー記録の「結果」に、直したか・確かめた結果を書く

### つまずきやすい点

- reload in の Save? [yes/no] は no。yes にすると、もどる先（保存した設定）が今の設定になって、保険の意味がなくなる
- 業者のユーザー（admin）を先に消さない。先に netadmin を作り、別の画面で netadmin で入れるのを確かめてから消す。今の画面は切れないが、切れたあとに入れなくなる
- vty を絞ったり transport input ssh にしたりしても、今つながっている画面はそのまま。直したつもりでも、新しくつなぐと入れないことがある。必ず別の画面で確かめてから reload cancel
- トランクの片側だけを mode trunk と nonegotiate にすると、反対側が dynamic auto・desirable のときはトランクにならず、その先が切れる（今回なら SJ-SW1 を先に直すと SJ-SW2 が切れる）。遠い側（SJ-SW2）を先に mode trunk にして、近い側（SJ-SW1）を直し、最後に遠い側に nonegotiate を足す
- ACL の行の番号は show running-config には出ない。show access-lists で番号を見る。remark も番号を 1 つ使う。間に入れるときは番号を付けて書く（例：25 deny …）
- standard ACL は「アドレス wildcard」。サブネットマスク（255.255.255.0）を書くとまちがった範囲になる（お題 227-2）
- switchport trunk allowed vlan 40 は「置きかえ」。足すときは switchport trunk allowed vlan add 40（お題 227-1）
- BPDU ガードは PC のポートだけ。スイッチどうしのポートに入れると、相手の BPDU で止まる（お題 227-5）

### 考えてみよう

答えは「解答例」タブのお題 226 の最後にあります。

1. 業者の設定で、いちばん先に直すものはどれですか。重さは、何を考えて決めましたか。
2. 社内の決まりを、レビューのたびに目で見比べるのは大変で、見落としも出ます。決まりを機械で確かめるにはどうしますか（お題 196〜199 の自動化とつなげて考えます）。
3. reload in の保険が役に立たないのは、どんなときですか。
4. 今回は自分で直しました。引きわたしの前に業者に直してもらうとしたら、何をどう伝えますか。

### 変更課題

1 階に会議室をつくることになりました。会議室用に VLAN 40（MEETING、10.226.40.0/24）を作り、SJ-SW1 の Fa0/5 に PC4 をつなぎます（PC4 は 10.226.40.14、ゲートウェイは 10.226.40.1）。会議室から管理の VLAN（99）には入れないようにします。2 階（SJ-SW2）には延ばしません。

- 入れる前に、自分で書いた変更をレビューする（チェックリストの「トランク」「ポート」「ACL」）
- ヒント：SJ-SW1 の Gi0/1 は allowed vlan add 40。Fa0/5 は UNUSED から会議室用にもどす（VLAN 40・説明・portfast・bpduguard・no shutdown）。SJ-RTR は Gi0/1.40 を作り、USER-IN の permit ip any any より上に、会議室から管理への deny を番号付きで入れる
- 確かめ方：PC4 から ping 10.226.40.1 と 10.226.100.10 が届き、10.226.99.11 には届かない。2 階の PC3 もそのまま使える。保存のあとで show archive config differences が !No changes were found

### 確かめる項目

確かめる項目は「試験項目一覧\_設定のレビュー.xlsx」の「お題 226」シートにあります。

## お題 227 障害対応 レビューしないで入れた変更のトラブル

お題 226 を直したあとの新宿支店で、変更をレビューしないで入れて起きた障害です。テンプレートは「お題 227-N …（障害あり）」です。申告だけを手がかりに、原因を見つけて直してください。障害対応の進め方と報告書のひな形は はじめに タブにあります。

変更のトラブルでは、何を変えたか（作業記録）と、いまの設定（show running-config・show access-lists・show interfaces trunk）と、保存した設定とのちがい（show archive config differences）が大きな手がかりになります。パスワードはお題 226 の決まりのとおりです（netadmin／Minato#Adm1n、enable secret は Minato#En4ble）。

### 227-1 2 階が全部つながらなくなった（VLAN 40 を延ばしたあと）

> 申告（新宿支店）：2 階にも会議室をつくることになり、会議室用の VLAN 40 を 2 階（SJ-SW2）まで延ばす作業をした。作業のあと、2 階の PC3 が本社にもどこにもつながらず、SJ-SW2 の管理（10.226.99.12）にも入れない。作業記録：SJ-SW1 の Gi0/2 と SJ-SW2 の Gi0/1 で switchport trunk allowed vlan 40 を入れ、SJ-SW2 に vlan 40 を作った。

ヒント：SJ-SW1 で show interfaces trunk（Vlans allowed on trunk）。switchport trunk allowed vlan と allowed vlan add のちがい。SJ-SW2 は管理に入れないので、コンソールから。

### 227-2 SSH でだれも入れない（vty を絞った直後から）

> 申告（情報システム部）：レビューの指摘で、SJ-RTR に SSH で入れるのを本社の管理 LAN（10.226.100.0/24）だけに絞った。作業者は本社の ADMIN-PC から SSH で作業し、access-class を入れて write memory をしてから抜けた。そのあと、本社からもだれも SSH で入れない（% Connection refused by remote host）。支店には人がいるので、コンソールはつなげる。

ヒント：コンソールから show access-lists VTY-MGMT（wildcard bits は？）。standard ACL は「アドレス wildcard」。

### 227-3 止めたはずの通信が止まっていない

> 申告（情報システム部）：セキュリティの担当から「新宿支店の利用者 PC からは、本社の監視サーバー（MON）の Web 画面を見られないようにしてほしい」と依頼があり、SJ-RTR の USER-IN に 1 行足した（write memory もした）。ところが、PC1 からはいまも http://10.226.100.10 が開ける。作業記録：ip access-list extended USER-IN に deny tcp 10.226.10.0 0.0.0.255 host 10.226.100.10 eq www を入れた。

ヒント：show access-lists USER-IN の番号と matches。PC1 で curl http://10.226.100.10 をしてから、もう一度見る。

### 227-4 停電のあと、会議室の PC だけつながらない

> 申告（新宿支店）：先週、新宿支店に会議室（VLAN 40、SJ-SW1 の Fa0/5 に PC4）を足した。作業のあとで PC4 から本社につながるのも確かめた。きのうの夜、ビルの停電で支店の機器が全部再起動した。けさ、会議室の PC4 だけがつながらない（ほかの PC は使える）。作業記録の「保存（write memory）」の欄は、SJ-SW1 だけ記入がある。

ヒント：show version（uptime と System returned to ROM by）。SJ-RTR で show ip interface brief。作業記録の設定（お題 226 の変更課題）と、いまの設定を比べる。

### 227-5 BPDU ガードを入れたら 2 階がつながらなくなった

> 申告（新宿支店）：レビューの指摘（利用者のポートに BPDU ガードを入れる）を、2 階の SJ-SW2 にも入れることになった。支店で SJ-SW2 のコンソールにつなぎ、「念のため全部のポートに」と interface range でまとめて入れて、write memory もした。そのあと、2 階の PC3 がどこにもつながらず、本社から SJ-SW2 の管理（10.226.99.12）にも入れない。1 階の PC1・PC2 は使える。

ヒント：SJ-SW2 のコンソールで show interfaces status err-disabled と show logging | include BPDU。BPDU を送ってくるのはだれ？

### 直したあとの確認

申告ごとの確認（5 件）は「試験項目一覧\_設定のレビュー.xlsx」の「お題 227」シートにあります。
