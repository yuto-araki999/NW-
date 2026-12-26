# 本社の通信を Cisco Secure Network Analytics で見る（Flexible NetFlow・ホスト グループ・アラーム）

Cisco Secure Network Analytics（SNA。前の名前は Stealthwatch）は、ルーターやスイッチが出す「フロー」（だれが・だれと・どのポートで・どれだけ通信したかの記録。NetFlow／IPFIX）を集めて分析し、ふだんとちがう動き（ポート スキャン、大量のデータの持ち出しなど）をアラームで知らせる製品です。中身（パケットそのもの）は見ないので、暗号化された通信でも、だれがどれだけ通信したかはわかります。このお題では、本社のルーターで Flexible NetFlow を設定して SNA に送り、SNA でホスト グループと Custom Security Event を設定します。構築のお題 261、障害対応のお題 262（262-1〜262-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_SNA.xlsx」（Excel、お題ごとのシート）にまとめています。設定を決めるときは「SNA 設定シート.xlsx」（書きこみ用。シートは 使い方・NetFlow・ホスト グループとイベント・作業の手順）を使います。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 261 本社の通信を Cisco Secure Network Analytics で見る（Flexible NetFlow・ホスト グループ・アラーム） | Flexible NetFlow（flow record・flow exporter・flow monitor）、Host Groups（Inside Hosts）、アラーム（Recon・Data Hoarding・Exfiltration）、Custom Security Event、Flow Search | Secure Network Analytics（Manager と Flow Collector）、Catalyst（IOS）の Flexible NetFlow、Linux（nmap・iperf3） | ★★★ | 2 時間 |
| 262 障害対応 SNA | お題 261 を終えた本社に起きた 5 つの障害 | exporter のポート、flow monitor を付けるインターフェース、ホスト グループ、レコードの項目、Custom Security Event の向き | ★★★ | 1.5 時間 |

## Cisco Secure Network Analytics のしくみ

### フローと Flexible NetFlow

- フローは「送信元の IP・宛先の IP・送信元のポート・宛先のポート・プロトコル」が同じパケットのまとまりです。ルーターは、インターフェースを通るパケットをフローごとに数え（キャッシュ）、フローが終わると（cache timeout inactive の秒数、通信がなかったら）出力します
- IOS の Flexible NetFlow は 3 つを組み合わせます：flow record（何を見分けて何を数えるか）、flow exporter（どこに送るか：宛先の IP・UDP ポート・送信元のインターフェース）、flow monitor（record と exporter を結びつける）。flow monitor をインターフェースに `ip flow monitor 名前 input` で付けると、そのインターフェースに入ってくるパケットのフローを記録します
- SNA の Flow Collector がフローを使うには、レコードに 送信元・宛先の IP、送信元・宛先のポート、プロトコル、バイト数、パケット数 などが必要です。NetFlow を受けるポートの初めの値は UDP 2055 です（Cisco の文書 220518）
- 使っている flow record は、そのままでは書きかえられません。インターフェースから flow monitor を外してから直します

### Host Groups

- SNA は、ホスト（IP）をホスト グループに分けます。Inside Hosts の下に、社内のアドレスのグループ（このお題では Servers・Clients）を作ります。どのグループにも入らないホストは Outside Hosts（Catch All）です
- アラームの多くは「Inside のホストが何をしたか」で出ます。社内のアドレスを Inside Hosts に入れないと、社内のホストも外のホストと見なされ、アラームが出ません

### アラーム

- Recon：ポート スキャンのように、たくさんの宛先・ポートに短く触る動き
- Suspect Data Hoarding：社内のホストが、ほかの社内のホストから大量のデータを集める動き（持ち出しの準備）
- Suspect Data Loss（Exfiltration）：社内のホストが、外へ大量のデータを送る動き
- Custom Security Event：自分で決める「あってはいけない通信」（Subject のホスト グループ → Peer のホスト グループ・ポート）。Subject は通信を始めた側です

### サンドボックスでの操作

- SNA をクリックすると、右に「Secure Network Analytics Manager」の画面が出ます。タブは Dashboard・Alarms・Flow Search・Host Groups・Custom Security Events・Network Devices です（実際の画面を簡単にした画面です）
- ルーターは、フローが終わってから出力します。すぐ出すには、HQ-RT で `clear flow monitor name SNA-MON force-export` を打ちます
- 試しの通信は WS01（Linux）で打ちます：`nmap -p 1-30 10.251.10.30`（ポート スキャン）、`iperf3 -c 10.251.10.20 -R -t 10`（ファイル サーバーから WS01 へ大量に送らせる）、`iperf3 -c 198.51.100.200 -t 10`（外へ大量に送る）、`nmap -Pn -p 3306 10.251.10.30`（DB に直接）
- （シミュレーター）Manager と Flow Collector をラボでは 1 台（SNA）にしました。アラームの判定としきい値はこのラボのものです（Recon は短いフローで 15 以上の宛先・ポート、Data Hoarding と Data Loss は 100 MB 以上。実機はふだんの動き（ベースライン）と比べて判定します）。Network Devices の「ちがうポートに届いた NetFlow」の数はラボだけの表示です

## お題 261 本社の通信を Cisco Secure Network Analytics で見る（Flexible NetFlow・ホスト グループ・アラーム）

本社（東京）では、サーバー（10.251.10.0/24）と社員の PC（10.251.20.0/24）を HQ-RT がつないでいます。セキュリティの担当は、PC が乗っ取られたときに、社内を探ったりデータを持ち出したりする動きに気づけるようにしたいと考えています。SNA（10.251.10.50）は置いてあり、まだ何も設定していません。

### 機器と配線

| 機器 | ポート | つながる先 | アドレス |
| --- | --- | --- | --- |
| HQ-RT | Gi0/0 | INET | 203.0.113.2/30（NAT の外側） |
| HQ-RT | Gi0/1 | SW-SRV | 10.251.10.1/24（サーバー） |
| HQ-RT | Gi0/2 | SW-CLI | 10.251.20.1/24（社員の PC） |
| SRV-FILE・SRV-DB | Ethernet0 | SW-SRV | 10.251.10.20（ファイル サーバー。iperf3 が待ち受け）・10.251.10.30（DB） |
| SNA | Ethernet0 | SW-SRV | 10.251.10.50（Manager と Flow Collector。NetFlow は UDP 2055） |
| WS01・PC02 | Ethernet0 | SW-CLI | 10.251.20.21（Linux。nmap・iperf3）・10.251.20.22（Windows） |
| DROP | Ethernet0 | INET | 198.51.100.200（外のサーバー。iperf3 が待ち受け） |

### 要件

- HQ-RT：flow record SNA-REC（match：ipv4 source address・ipv4 destination address・ipv4 protocol・transport source-port・transport destination-port・interface input、collect：counter bytes・counter packets・interface output・timestamp sys-uptime first・last）
- HQ-RT：flow exporter SNA-EXP（destination 10.251.10.50・source GigabitEthernet0/1・transport udp 2055・export-protocol netflow-v9）
- HQ-RT：flow monitor SNA-MON（record SNA-REC・exporter SNA-EXP・cache timeout active 60・inactive 15）を Gi0/1 と Gi0/2 に input で付ける
- SNA：Host Groups の Inside Hosts に Servers（10.251.10.0/24）と Clients（10.251.20.0/24）
- SNA：Custom Security Event「DB-from-Clients」（Subject Clients・Peer Servers・TCP 3306）
- WS01 の試しの通信で、Recon・Suspect Data Hoarding・Suspect Data Loss・Custom Security Event のアラームが WS01（10.251.20.21）に出る。PC02 のふつうの通信ではアラームは出ない

### 進める順番

1. WS01 でポート スキャン → SNA の Flow Search に何もない（NetFlow の設定がない）
2. HQ-RT：flow record → flow exporter → flow monitor → インターフェースに付ける → `show flow exporter SNA-EXP`・`show flow monitor SNA-MON`
3. WS01 でポート スキャン → `show flow monitor SNA-MON cache` → `clear flow monitor name SNA-MON force-export` → SNA の Flow Search と Network Devices（フローは届くが、アラームは出ない）
4. SNA：Host Groups に Servers と Clients → Alarms に Recon
5. SNA：Custom Security Event を作る → WS01 で大量のダウンロード・外への送信・DB への接続 → force-export → Alarms・Dashboard・Flow Search
6. HQ-RT：`copy running-config startup-config`

### つまずきやすい点

- exporter の UDP ポートを入れないと、初めの値（このラボの IOS では 9995）で送り、Flow Collector（2055）に届きません
- flow monitor は付けたインターフェースに「入ってくる」パケットだけを見ます。PC 側のインターフェースに付けないと、PC が始めた通信が見えません
- Inside Hosts にグループを作らないと、アラームが出ません
- レコードに counter bytes がないと、バイト数が 0 になり、大量の通信のアラームが出ません。使っている record を直すときは、先にインターフェースから flow monitor を外します
- Custom Security Event の Subject は「通信を始めた側」です

### 考えてみよう

答えは「解答例」タブにあります。

1. SNA は通信の中身を見ないのに、データの持ち出しに気づけるのはなぜでしょう
2. flow monitor を input だけで付けているのに、両方向の通信が見えるのはなぜでしょう（このお題の構成で）
3. ホスト グループを細かく分けると、どんなよいことがあるでしょう
4. フローを UDP で送るのは、どんなよいところと困るところがあるでしょう

### 変更課題

社員の PC から外への Telnet（TCP 23。暗号化しない古いリモート ログイン）は使わない決まりです。使われたら気づけるようにします。

- SNA：Custom Security Event「Telnet-to-Outside」（Subject Clients・Peer Outside Hosts・TCP 23）
- WS01 で `nmap -Pn -p 23 198.51.100.200` → force-export → Alarms に Custom Security Event：Telnet-to-Outside

### 確かめる項目

確かめる項目は「試験項目一覧\_SNA.xlsx」のお題 261 のシートにあります。

## お題 262 障害対応 SNA

お題 261 を終えた本社で、5 つの障害の申告がありました。どれも、お題 261 の完成形に障害を 1 つ入れてあります。申告を読み、原因を見つけて直し、報告します。

SNA の障害では、まず「フローが届いているか」（Network Devices・Flow Search、ルーターの `show flow exporter`・`show flow monitor ... cache`）と、「届いたフローをどう見ているか」（ホスト グループ・バイト数・Custom Security Event の向き）を分けて考えます。試しの通信は WS01 で打ち、HQ-RT で force-export してから SNA を見ます。

### 262-1 SNA にフローがひとつも出てこない

> 情報システムから：「HQ-RT の NetFlow を設定したのに、SNA の Flow Search に何も出てこない」。ネットワークの担当のメモ：「flow exporter は、宛先の IP だけ入れた。ほかは初めのまま」

ヒント：`show flow exporter SNA-EXP` の Destination Port を見ます。

### 262-2 外への大量の送信のアラームが出ない

> セキュリティの担当から：「WS01 から外へ大量に送った試しをしたのに、Suspect Data Loss が出ない。サーバーどうしの通信はフローに出ている」

ヒント：Network Devices の Interfaces と、HQ-RT の `show flow interface` を見ます。

### 262-3 フローは出ているのに、アラームがひとつも出ない

> セキュリティの担当から：「SNA の Flow Search にはフローが出ている。でもポート スキャンをしても Recon が出ない」。情報システムのメモ：「SNA は入れ直したばかり」

ヒント：Flow Search の Subject と Peer のホスト グループを見ます。

### 262-4 大量の通信のアラームだけ出ない

> セキュリティの担当から：「Recon は出るのに、大量のダウンロードや外への送信のアラームが出ない。Flow Search のバイト数が全部 0 B」。ネットワークの担当のメモ：「flow record は、項目を減らして作り直した」

ヒント：`show flow record` と、Network Devices の注意を見ます。

### 262-5 DB への直接の接続のアラームが出ない

> セキュリティの担当から：「WS01 から SRV-DB の 3306 につないだのに、Custom Security Event のアラームが出ない。Flow Search にはそのフローがある」

ヒント：Custom Security Events の Subject と Peer を見ます。

### 直したあとの確認

申告ごとの確認（5 つの申告の確認の手順と期待する結果）は「試験項目一覧\_SNA.xlsx」のお題 262 のシートにあります。どの障害でも、最後に WS01 の試しの通信で、Recon・Suspect Data Hoarding・Suspect Data Loss・Custom Security Event が出ることを確かめます。
