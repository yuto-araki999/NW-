# 本社と支店から SaaS の見え方を Cisco ThousandEyes で測る（Enterprise Agent・テスト・Path Visualization・アラート）

Cisco ThousandEyes は、「社員から見て、アプリやサイトがちゃんと使えているか」と「その途中のネットワークのどこで問題が起きているか」を、いろいろな場所から測って見せるサービスです。測る役は「エージェント」で、自分の会社の中に置く Enterprise Agent と、ThousandEyes が世界中に用意している Cloud Agent があります。エージェントはクラウドの ThousandEyes から「何を測るか」（テスト）を受け取り、決まった間隔で測って結果を送ります。このお題では、本社と支店の Linux に Enterprise Agent を入れ、SaaS（app.saas.example）を測るテストとアラートを作ります。構築のお題 270、障害対応のお題 271（271-1〜271-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_ThousandEyes.xlsx」（Excel、お題ごとのシート）にまとめています。設定を決めるときは「ThousandEyes 設定シート.xlsx」（書きこみ用。シートは 使い方・エージェント・テストとアラート・作業の手順）を使います。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 270 本社と支店から SaaS の見え方を Cisco ThousandEyes で測る（Enterprise Agent・テスト・Path Visualization・アラート） | Enterprise Agent のインストールと登録（Account Group Installation Token）、Cloud Agent、HTTP Server と Agent to Server のテスト、Views・Path Visualization、Alert Rules | ThousandEyes（クラウド）、Linux（Rocky Linux 9）の Enterprise Agent、Catalyst（IOS）の ACL と NAT | ★★★ | 2 時間 |
| 271 障害対応 ThousandEyes | お題 270 を終えた本社と支店に起きた 5 つの障害 | エージェントの通信（TCP 443）、トークン、途中の ACL、アラート ルールの付け忘れ、テストの URL | ★★★ | 1.5 時間 |

## Cisco ThousandEyes のしくみ

### エージェント

- Enterprise Agent：自分の会社のネットワークに置くエージェントです。Linux に入れる（Linux Package）、仮想アプライアンス、Docker、Cisco のルーターやスイッチの上で動かす、などの入れ方があります。このお題では Linux に入れます
- Cloud Agent：ThousandEyes が世界の都市に用意しているエージェントです（このお題では Tokyo, Japan）。インターネット側から見た SaaS の様子がわかります
- エージェントは、入れるときに Account Group Installation Token（32 文字）を使って、自分のアカウント グループに登録されます。トークンは Network & App Synthetics > Agent Settings > Enterprise Agents の「+ Add New Enterprise Agent」に出ています
- エージェントは自分から ThousandEyes のクラウドへ TCP 443 でつなぎます（登録先は c1.thousandeyes.com）。外から中へ入る通信の許可は要りませんが、途中のファイアウォールや ACL で、エージェントから外への TCP 443 と DNS を通す必要があります

### テスト

- HTTP Server：URL を開いて、名前を引く（DNS）→ つなぐ（TCP）→ 暗号化（SSL）→ 送る → 返事を受け取る、までを測ります。結果は Availability（使えた割合）・Response Code・Response Time です
- Agent to Server：エージェントから宛先のポートまでのネットワークを測ります。結果は Loss（届かなかった割合）・Latency（遅れ）と、Path Visualization（途中の経路）です
- Path Visualization：エージェントから宛先までの途中の機器（ホップ）を並べて見せます。どこで止まっているか、どこで遅れているかがわかります
- テストは Network & App Synthetics > Test Settings の「Add New Test」で作り、結果は Network & App Synthetics > Views で見ます

### アラート

- Alert Rules（Alerts > Alert Rules。画面の版によっては Manage の中）は「どうなったら知らせるか」の決まりです。テストに付けた（テストの設定の Alerts で Enable にした）ルールだけが働きます
- 新しいテストには、Default のルール（Default HTTP Server Alert Rule 2.0・Default Network Alert Rule 2.0）が付きます。チェックを外すと、そのテストではアラートが出ません

### サンドボックスでの操作

- TE をクリックすると、右に ThousandEyes の画面が出ます。タブは Agent Settings・Test Settings・Views・Alerts です（実際の画面を簡単にした画面です）
- エージェントは TE-AGT-HQ・TE-AGT-BR（Linux）に、Agent Settings に出ている 3 行（curl -Os・chmod +x・sudo ./install\_thousandeyes.sh -b トークン）で入れます。サービスは te-agent、設定は /etc/te-agent.cfg、ログは /var/log/agent/te-agent.log です。エージェントの名前は、Linux のホスト名（te-agt-hq・te-agt-br）になります
- （シミュレーター）ThousandEyes のクラウドは、ラボでは 1 台（TE、192.0.2.60）にしました。c1.thousandeyes.com と downloads.thousandeyes.com の名前は PUB-DNS に登録してあります。実機のエージェントは、c1 のほかにもデータの送り先などへ TCP 443 でつなぎます
- （シミュレーター）実機はテストの間隔（2 分など）ごとに測りますが、ラボでは、つながり・電源・設定が変わるとすぐに測り直します（Run Now でも測れます）。応答時間・遅れの数字と、アラートの判定（1 回の結果で決める）はこのラボのものです。Cloud Agent の Tokyo, Japan は、TE の機器から測ります

## お題 270 本社と支店から SaaS の見え方を Cisco ThousandEyes で測る（Enterprise Agent・テスト・Path Visualization・アラート）

本社（東京）と支店（大阪）の社員は、SaaS（https://app.saas.example/login）を使っています。支店からインターネットへは、HQ-RT を通って出ます。情報システムは、「SaaS が遅い・使えない」と言われたときに、社内のネットワーク・インターネット・SaaS のどこが悪いかをすぐ見分けられるようにしたいと考えています。ThousandEyes のアカウントはあり、エージェントもテストもまだありません。

### 機器と配線

| 機器 | ポート | つながる先 | アドレス |
| --- | --- | --- | --- |
| HQ-RT | Gi0/0 | INET | 203.0.113.2/30（NAT の外側） |
| HQ-RT | Gi0/1 | SW-HQ | 10.253.10.1/24（本社の LAN） |
| HQ-RT | Gi0/2 | BR-RT | 172.16.253.1/30（支店との専用線） |
| BR-RT | Gi0/0・Gi0/1 | HQ-RT・SW-BR | 172.16.253.2/30・10.253.20.1/24（支店の LAN。初めの経路は HQ-RT） |
| TE-AGT-HQ・PC01 | Ethernet0 | SW-HQ | 10.253.10.21（Linux）・10.253.10.22（Windows） |
| TE-AGT-BR・PC02 | Ethernet0 | SW-BR | 10.253.20.21（Linux）・10.253.20.22（Windows） |
| PUB-DNS・TE | Ethernet0 | SW-NET（INET の Gi0/1） | 192.0.2.53（DNS）・192.0.2.60（ThousandEyes。c1・downloads.thousandeyes.com） |
| SAAS | Ethernet0 | INET の Gi0/2 | 198.51.100.80（app.saas.example） |

### 要件

- TE-AGT-HQ・TE-AGT-BR：Enterprise Agent を入れ、Agent Settings に te-agt-hq・te-agt-br が Online で出る
- テスト SaaS-App：HTTP Server、URL https://app.saas.example/login、Interval 2 分、Agents は te-agt-hq・te-agt-br・Tokyo, Japan
- テスト SaaS-Net：Agent to Server、Target app.saas.example、Port 443、Interval 2 分、Agents は te-agt-hq・te-agt-br
- どちらのテストにも Default のアラート ルールを付ける（初めのまま）
- Views で SaaS-App が 3 か所とも Availability 100%（Response Code 200）、SaaS-Net が Loss 0%。Path Visualization で、支店からの経路が BR-RT → HQ-RT → INET を通るのが見える
- SAAS の電源を切るとアラートが出て、入れると消える

### 進める順番

1. TE：Agent Settings > Enterprise Agents > + Add New Enterprise Agent で、トークンと 3 行のコマンドを見る
2. TE-AGT-HQ：`curl -Os https://downloads.thousandeyes.com/agent/install_thousandeyes.sh` → `chmod +x install_thousandeyes.sh` → `sudo ./install_thousandeyes.sh -b トークン` → `systemctl status te-agent`
3. TE-AGT-BR：同じように入れる → TE の Agent Settings で 2 台が Online
4. TE：Test Settings > Add New Test で SaaS-App と SaaS-Net を作る
5. TE：Views で結果と Path Visualization を見る
6. SAAS の電源を切る → Views・Alerts → 電源を入れる → アラートが消える

### つまずきやすい点

- ダウンロードしたスクリプトは、そのままでは動きません（Permission denied）。chmod +x で動かせるようにします
- インストールは root の権限が要ります。sudo を付けます
- エージェントが出てこないときは、te-agent が動いているか・トークンが合っているか・エージェントから c1.thousandeyes.com の TCP 443 に届くか、の順に見ます
- テストに選べるのは、Online で出ているエージェントだけです
- Alerts のチェックを外したテストでは、結果が 0% になってもアラートは出ません

### 考えてみよう

答えは「解答例」タブにあります。

1. 同じ SaaS を、本社・支店の Enterprise Agent と Cloud Agent の両方から測るのはなぜでしょう
2. SaaS-App（HTTP Server）が 0% なのに、SaaS-Net（Agent to Server）は Loss 0% のとき、どこを疑うでしょう
3. エージェントを登録するのに、外から社内へ入る通信の許可が要らないのはなぜでしょう
4. アラート ルールを「1 回の失敗」ではなく「何か所かで・何回か続いたら」知らせる決まりにすることが多いのはなぜでしょう

### 変更課題

SaaS が使えなくなったら、SaaS の担当にも知らせたいので、SaaS-App 用のアラート ルールを足します。

- TE：Alerts でアラート ルール「SaaS-Down」（Web - HTTP Server：Error type is Any）を作る
- TE：Test Settings で SaaS-App の Alerts に SaaS-Down を Enable にする（SaaS-Net には付けない）
- SAAS の電源を切る → Alerts に SaaS-Down のアラートが SaaS-App にだけ出る → 電源を入れる

### 確かめる項目

確かめる項目は「試験項目一覧\_ThousandEyes.xlsx」のお題 270 のシートにあります。

## お題 271 障害対応 ThousandEyes

お題 270 を終えた本社と支店で、5 つの障害の申告がありました。どれも、お題 270 の完成形に障害を 1 つ入れてあります。申告を読み、原因を見つけて直し、報告します。

ThousandEyes の障害では、まず「エージェントが Online か」（Agent Settings、Linux の te-agent とログ）と、「テストの結果が、どの場所から・どこまで届いて止まっているか」（Views の Error と Path Visualization）を分けて考えます。全部の場所で悪いなら SaaS かテストの設定、一部の場所だけ悪いならその場所のネットワークを疑います。

### 271-1 本社のエージェントだけ Offline になった

> ネットワークの担当から：「きのう HQ-RT に、本社の LAN から外へ出る通信を絞る ACL を入れた。けさから ThousandEyes で TE-AGT-HQ が Offline になり、SaaS-App の本社の結果が出ない。PC01 から SaaS は使える」

ヒント：TE-AGT-HQ から `curl -v https://c1.thousandeyes.com` と、HQ-RT の `show access-lists LAN-IN` を見ます。

### 271-2 支店のエージェントが Agent Settings に出てこない

> 情報システムから：「支店の TE-AGT-BR にもエージェントを入れて、te-agent も動いている。でも Agent Settings に出てこないので、テストに選べない」。入れた人のメモ：「トークンは、前に試したときのメモからコピーした」

ヒント：`cat /var/log/agent/te-agent.log` と `cat /etc/te-agent.cfg` を見て、Agent Settings のトークンと比べます。

### 271-3 支店からだけ SaaS-App が 0% になる

> 支店（大阪）から：「SaaS が使えない」。ThousandEyes の SaaS-App は、本社と Tokyo, Japan は 100%、te-agt-br だけ 0%。ネットワークの担当のメモ：「前に、支店から別の SaaS を使わせないための設定を入れたことがある」

ヒント：Views の Path Visualization で、te-agt-br の経路がどこで止まっているかを見ます。

### 271-4 SaaS が止まったのにアラートが出ない

> 情報システムから：「SAAS が止まっている。ThousandEyes の Views では 0% になっているのに、Alerts には何も出ていない」。テストを作った人のメモ：「テストを作るとき、知らないチェックは外した」

ヒント：Alerts の Alert Rules の Tests の欄と、Test Settings のテストの Alerts を見ます。

### 271-5 どこからでも SaaS-App が 0% になる

> 情報システムから：「ThousandEyes の SaaS-App が、本社・支店・Tokyo, Japan の全部で 0%。でも PC01・PC02 のブラウザーでは https://app.saas.example/login が開ける」

ヒント：Views の Response Code と、Test Settings の URL を見ます。

### 直したあとの確認

申告ごとの確認（5 つの申告の確認の手順と期待する結果）は「試験項目一覧\_ThousandEyes.xlsx」のお題 271 のシートにあります。どの障害でも、最後に Views で SaaS-App が 3 か所とも 100%、SaaS-Net が Loss 0%、Alerts にアラートがないことを確かめます。
