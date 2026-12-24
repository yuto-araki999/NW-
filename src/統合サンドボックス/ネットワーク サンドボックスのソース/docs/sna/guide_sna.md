## Cisco Secure Network Analytics（お題 251・252）で使う画面とコマンド

SNA（Cisco Secure Network Analytics の Manager と Flow Collector。ラボでは 1 台）をクリックすると、右に「Secure Network Analytics Manager」の画面が出ます（実際の画面を簡単にした画面です。メニューの名前は実機に合わせていますが、並びや見た目はちがいます）。

Manager の画面（SNA）：

| タブ | できること |
| --- | --- |
| Dashboard | アラームの出たホストの数、カテゴリーごとの数（Recon・Data Hoarding・Exfiltration・Custom）、Top Alarming Hosts、受け取ったフローの数 |
| Alarms | Host（とホスト グループ）・Alarm・Category・Peer・Details |
| Flow Search | Subject・Peer の IP、Port で探す。Start・Subject・Peer（ホスト グループ）・Port・Bytes・Packets・Exporter（入ってきたインターフェース） |
| Host Groups | Inside Hosts の下のグループ（名前と CIDR）を作る・変える・消す。どれにも入らないホストは Outside Hosts（Catch All） |
| Custom Security Events | 名前・Subject のホスト グループ・Peer のホスト グループ・プロトコルとポート |
| Network Devices | Flow Collector（受けるポート UDP 2055・受け取ったフロー）と、Exporter（ルーター）ごとのフローの数・インターフェース・注意（レコードの項目が足りない など） |

覚えておくこと：

- Flow Collector が NetFlow を受けるポートの初めの値は UDP 2055。フローには 送信元・宛先の IP、ポート、プロトコル、バイト数、パケット数 などが要る（Cisco の文書 220518）
- アラームの多くは Inside のホストについて出る。社内のアドレスを Inside Hosts のグループに入れる
- Custom Security Event の Subject は通信を始めた側、Peer は受ける側

HQ-RT（IOS の Flexible NetFlow）：

| コマンド | すること・見ること |
| --- | --- |
| flow record 名前 → match …・collect … | 何で見分けて（match）、何を数えるか（collect counter bytes・counter packets など） |
| flow exporter 名前 → destination IP・source インターフェース・transport udp 2055・export-protocol netflow-v9 | どこに送るか |
| flow monitor 名前 → record 名前・exporter 名前・cache timeout active／inactive 秒 | record と exporter を結ぶ。フローを出力するまでの時間 |
| interface … → ip flow monitor 名前 input | そのインターフェースに入ってくるフローを記録 |
| show flow exporter 名前 | 宛先の IP とポート（Destination Port）、送った数 |
| show flow monitor 名前・show flow monitor 名前 cache | 結びつき、いまのフロー（送信元・宛先・ポート・入ったインターフェース・バイト数） |
| show flow record・show flow interface | レコードの項目、インターフェースごとの monitor |
| clear flow monitor name 名前 force-export | いまのフローをすぐ出力する |

使っている flow record は書きかえられません（`% Flow Record: … is in use by flow monitor …`）。インターフェースから `no ip flow monitor 名前 input` で外してから直します。

WS01（Linux）での試しの通信：`nmap -p 1-30 10.251.10.30`（ポート スキャン）・`iperf3 -c 10.251.10.20 -R -t 10`（相手から自分へ大量に送らせる。-R は逆向き）・`iperf3 -c 198.51.100.200 -t 10`（外へ大量に送る）・`nmap -Pn -p 3306 10.251.10.30`（1 つのポートだけ）。

（シミュレーター）Manager と Flow Collector をラボでは 1 台にしました。アラームの判定としきい値はこのラボのもの（Recon は短いフローで 15 以上の宛先・ポート、Data Hoarding と Data Loss は 100 MB 以上）で、実機はふだんの動き（ベースライン）と比べて判定します。Concern Index・Target Index、ポリシーの細かい調整、Flow Sensor、Cognitive Intelligence、ISE との連携（ユーザー名）は入れていません。
