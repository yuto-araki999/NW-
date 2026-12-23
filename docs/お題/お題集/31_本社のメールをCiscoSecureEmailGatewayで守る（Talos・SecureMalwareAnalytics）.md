# 本社のメールを Cisco Secure Email Gateway で守る（Talos・Secure Malware Analytics）

Cisco Secure Email Gateway（前の名前は Email Security Appliance、ESA）は、会社のメール サーバーの手前に置く、メールのセキュリティの機器です。インターネットから来たメールを先に受け取り、送ってきたサーバーの評価（Talos の SBRS）で接続を断ったり、スパムやマルウェアの添付を止めたりしてから、社内のメール サーバーに渡します。社内から外へのメールも ESA を通して出します。このお題では、MX を ESA に向け、HAT・RAT・SMTP Routes・ポリシーを設定します。構築のお題 245、障害対応のお題 246（246-1〜246-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_SecureEmail.xlsx」（Excel、お題ごとのシート）にまとめています。設定を決めるときは「Secure Email 設定シート.xlsx」（書きこみ用。シートは 使い方・DNS と NAT・HAT と RAT・作業の手順）を使います。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 245 本社のメールを Cisco Secure Email Gateway で守る（Talos の評価・Secure Malware Analytics） | MX と静的 NAT、HAT（送信元グループと SBRS）、RAT、SMTP Routes、RELAYLIST、Incoming Mail Policy（アンチスパム・AMP）、Commit、Message Tracking、mail_logs | Secure Email Gateway（GUI と CLI）、Talos の評価、Catalyst（IOS）の NAT、Windows の DNS、Linux の Postfix | ★★★ | 2 時間 |
| 246 障害対応 Secure Email | お題 245 を終えた本社に起きた 5 つの障害 | Commit 忘れ、SMTP Routes、RELAYLIST、BLOCKED_LIST、予備の MX と NAT | ★★★ | 1.5 時間 |

## Cisco Secure Email Gateway のしくみ

### メールの流れ

- インターネットのメール サーバーは、あて先のドメインの MX を DNS で引いて、そこに SMTP（TCP 25）でつなぎます。ESA を入れるときは、MX を ESA の名前（このお題では esa.minato.example）に向けます
- ESA は受け取ったメールを、SMTP Routes で決めた社内のメール サーバー（このお題では MAIL01）に渡します。SMTP Routes にないドメインは、MX を引いて配送します
- 社内から外へのメールは、社内のメール サーバーが ESA に中継を頼みます（Postfix の `relayhost`）。ESA は、許した送信元（RELAYLIST）からのメールだけを外に中継します
- 社内のメール サーバーに外から直接届く道（古い MX や公開の NAT）が残っていると、ESA を通らないメールが届きます。ESA を入れたら、その道は閉じます

### HAT と Mail Flow Policy

- HAT（Host Access Table）は、つないできた送信元を「送信元グループ」に分けます。送信元グループは上から順に見て、最初に当たったグループになります。どれにも当たらないと ALL です
- 送信元グループには、IP・CIDR・ドメイン（逆引きの名前）・SBRS の範囲を入れます。SBRS（SenderBase Reputation Score）は、Talos（Cisco の脅威インテリジェンス）が送信元の IP につけた評価で、-10.0〜+10.0 です。評価がないと None、プライベート アドレスは rfc1918 と出ます（Cisco の文書 214631）
- 送信元グループごとに Mail Flow Policy が決まっています。初めからあるのは ALLOWED_LIST（`$TRUSTED`：アンチスパムを通さない）・BLOCKED_LIST（`$BLOCKED`：接続を拒否）・SUSPECTLIST（`$THROTTLED`）・UNKNOWNLIST（`$ACCEPTED`）と、外への中継の RELAYLIST（`$RELAYED`）です（Cisco の文書 217140・118219）
- SBRS で拒否したときの返事の例は「554 Your access to this mail system has been rejected due to the sending MTA's poor reputation. …」です（Cisco の文書 200436）

### RAT・SMTP Routes・ポリシー

- RAT（Recipient Access Table）は、受け取るあて先のドメインの表です。初めは全部 Reject で、オープン リレー（だれのメールでも中継する）にならないようになっています。会社のドメインを Accept で足します。RAT にないドメインあては「550 #5.1.0 Address rejected.」で断ります（Cisco の文書 215912・117976）
- `$RELAYED` のポリシーで受けたメール（社内から外へ）は、RAT を見ません
- Incoming Mail Policies の Default Policy で、アンチスパム・アンチウイルス・AMP（Advanced Malware Protection。添付のファイルの評価。悪いと判断されたファイルは Secure Malware Analytics の解析にもつながります）を使います。スパムは Spam Quarantine（隔離）に入れると、あとで届けたり消したりできます

### Commit

- GUI や CLI で変えた設定は、Commit するまで動きに反映されません。GUI の右上の Commit Changes（CLI の `commit`）で反映します。反映していない変更があると、GUI に Uncommitted Changes と出ます

### 記録

- mail_logs：1 つの接続に ICID、1 通のメッセージに MID、配送の接続に DCID がつきます。`grep "ICID 101" mail_logs` のように、番号で追いかけます（Cisco の文書 118552）
- Message Tracking（GUI）：送信元・あて先・件名でメッセージを探し、どの送信元グループに入り、どう判定され、どこに配送されたかを見ます

### サンドボックスでの操作

- ESA をクリックすると、右に「Secure Email Gateway の GUI」の画面が出ます。上に Commit Changes、タブは 概要・Network（Listeners・SMTP Routes）・HAT・RAT・Incoming Mail Policies・Message Tracking・Spam Quarantine・Talos（実際の GUI を簡単にした画面です）
- ESA をダブルクリックすると CLI です。使えるのは `tail mail_logs`・`grep "文字" mail_logs`・`status`・`commit`・`clearchanges`・`deliverynow`・`help` だけです
- メールは Linux（Postfix）のサーバーで送ります：`echo "本文" | mail -r 送り主 -s "件名" あて先`（添付は `-a ファイル`）。結果は送った側の `/var/log/maillog`、届いたメールは MAIL01 の `/var/spool/mail/ユーザー` で見ます
- （シミュレーター）Talos の評価はこのラボの値です（198.51.100.25 は 3.5、192.0.2.66 は -7.8、ほかは None）。アンチスパムはキーワード（当選・今すぐクリック・FREE GIFT など）で判定するラボのエンジン、AMP は Secure Endpoint のお題と同じ架空の検体（invoice_2026.exe が悪い）で判定します。mail_logs の行は Cisco の文書の例の形にそろえ、形を確かめられなかった行には（シミュレーター）を付けています

## お題 245 本社のメールを Cisco Secure Email Gateway で守る（Talos の評価・Secure Malware Analytics）

本社（東京）のメールは、いまは外から MAIL01（Postfix、mail.minato.example）に直接届いています。MAIL01 の公開アドレスは 203.0.113.4（HQ-RT の静的 NAT）、MX は mail.minato.example です。この前に Cisco Secure Email Gateway（ESA）を入れます。ESA は初期設定のウィザードを終えたところで、ホスト名 esa.minato.example、IP 10.245.10.10、DNS は 192.0.2.53 が入っています。

### 機器と配線

| 機器 | ポート | つながる先 | アドレス |
| --- | --- | --- | --- |
| HQ-RT（本社） | Gi0/0 | INET | 203.0.113.2/29（NAT の外側。既定ルートは 203.0.113.1） |
| HQ-RT | Gi0/1 | SW1 | 10.245.10.1/24（NAT の内側） |
| ESA | Ethernet0（Data 1） | SW1 | 10.245.10.10（公開は 203.0.113.3 にする） |
| MAIL01 | Ethernet0 | SW1 | 10.245.10.25（Postfix。ユーザー yamada・suzuki。いまの公開は 203.0.113.4） |
| PUB-DNS | Ethernet0 | INET 側 | 192.0.2.53（minato.example・partner.example・startup.example・cheap-deals.example のゾーン。会社が借りている DNS の代わり） |
| PARTNER・STARTUP | Ethernet0 | INET 側 | 198.51.100.25（取引先 partner.example、ユーザー tanaka）・198.51.100.99（初めての相手 startup.example） |
| SPAMMER | Ethernet0 | INET 側 | 192.0.2.66（cheap-deals.example。迷惑メールを送る） |

PUB-DNS には esa.minato.example（203.0.113.3）の A レコードを登録済みです。

### 要件

- HQ-RT：ESA の静的 NAT（10.245.10.10 ↔ 203.0.113.3）
- PUB-DNS：minato.example の MX を esa.minato.example（優先度 10）に変える（mail.minato.example の MX は消す）
- ESA：RAT に minato.example（Accept）、SMTP Routes で minato.example → 10.245.10.25、HAT の RELAYLIST に 10.245.10.25
- ESA：Incoming Mail Policies の Default Policy で、アンチスパムは Spam Quarantine、AMP（File Reputation）を有効にして悪いファイルは Drop Message
- ESA：Commit Changes
- 外から：取引先のメールは届く、SPAMMER は 554 で断られる、悪い添付（invoice_2026.exe）のメールは捨てられる、STARTUP のスパムは Spam Quarantine に入る
- MAIL01：外へのメールを ESA に中継する（`relayhost = [10.245.10.10]`）。取引先に届く
- HQ-RT：MAIL01 の静的 NAT を外す（外から MAIL01 に直接つながらないようにする）

### 進める順番

1. いまを見る：PARTNER から yamada@minato.example に送り、`/var/log/maillog` の relay=（mail.minato.example に直接届く）
2. HQ-RT：`ip nat inside source static 10.245.10.10 203.0.113.3`
3. PUB-DNS：`Remove-DnsServerResourceRecord -ZoneName minato.example -Name "@" -RRType MX -Force`・`Add-DnsServerResourceRecordMX -ZoneName minato.example -Name "@" -MailExchange esa.minato.example -Preference 10`・`Resolve-DnsName minato.example -Type MX`
4. PARTNER から送る → 550 #5.1.0 Address rejected.（RAT が空）
5. ESA の GUI：RAT・SMTP Routes・HAT の RELAYLIST・Incoming Mail Policies → Commit Changes（Commit の前に送って、まだ断られることも見る）
6. PARTNER・SPAMMER・STARTUP から送る（PARTNER は `-a /home/tanaka/invoice_2026.exe` と `-a /home/tanaka/report_q3.pdf` も）→ 送った側の maillog、MAIL01 の yamada のメールボックス、ESA の Message Tracking・Spam Quarantine、CLI の `grep "SG" mail_logs`
7. MAIL01：`postconf -e 'relayhost = [10.245.10.10]'`・`systemctl reload postfix` → yamada から tanaka@partner.example に送る
8. HQ-RT：`no ip nat inside source static 10.245.10.25 203.0.113.4`、保存

### つまずきやすい点

- GUI で設定しても、Commit するまでは動きが変わりません
- RAT に会社のドメインがないと、外からのメールは全部 550 #5.1.0 で断られます
- SMTP Routes の宛先をまちがえると、メールは ESA の配送待ちにたまります（送った側にはエラーが返らない）。直したら `deliverynow` で送り直します
- RELAYLIST に社内のメール サーバーがないと、外へのメールは RAT で断られます
- BLOCKED_LIST に広い範囲を入れると、評価のよい相手まで断ります
- 古い MX（予備の MX）や MAIL01 の公開の NAT が残っていると、迷惑メールは ESA を通らずに届きます

### 考えてみよう

答えは「解答例」タブにあります。

1. 評価（SBRS）で断るのを、メッセージを受け取ったあとではなく、接続のはじめ（HAT）でするのはなぜでしょう
2. RAT を Accept（すべて）にすると、何が起きるでしょう
3. 悪い添付のメールを「捨てる」と、送った人にはエラーが返りません。よいところと、困るところは何でしょう
4. 取引先を ALLOWED_LIST（`$TRUSTED`）に入れると、何が変わるでしょう。気をつけることは何でしょう

### 変更課題

取引先 partner.example のメール サーバー（mx.partner.example）からのメールは、アンチスパムを通さずに届けることになりました。

- ESA：HAT の ALLOWED_LIST に mx.partner.example を足して Commit
- PARTNER から「FREE GIFT」を含むメールを送ると、Spam Quarantine に入らずに yamada に届く（Message Tracking で ALLOWED_LIST・`$TRUSTED`）

### 確かめる項目

確かめる項目は「試験項目一覧\_SecureEmail.xlsx」のお題 245 のシートにあります。

## お題 246 障害対応 Secure Email

お題 245 を終えた本社で、5 つの障害の申告がありました。どれも、お題 245 の完成形に障害を 1 つ入れてあります。申告を読み、原因を見つけて直し、報告します。

メールの障害では、まず送った側の `/var/log/maillog`（相手の返事：550・554・つながらない）を見て、どこで止まったかを決めます。ESA では mail_logs の ICID の行（どの送信元グループか、RAT で断ったか）、Message Tracking（配送したか・待ちか）、GUI の上の Uncommitted Changes を見ます。

### 246-1 外からのメールが、全部返ってくる

> 取引先から：「御社あてのメールが全部返ってくる。エラーは 550 #5.1.0 Address rejected.」。情報システムのメモ：「昨夜、ESA の画面で RAT に minato.example を足して保存した」

ヒント：GUI の上の表示と、CLI の `grep "Rejected by RAT" mail_logs` を見ます。

### 246-2 取引先のメールが届かない（返っても来ない）

> 取引先から：「昨日送ったメールが届いていないと言われた。こちらにはエラーが返ってきていない」。ESA の Message Tracking では、取引先のメールは「配送待ち」。担当のメモ：「SMTP Routes を見直して入れ直した」

ヒント：Network の SMTP Routes と、mail_logs の DCID の行を見ます。直したあと、たまったメールをどう送り直すかも考えます。

### 246-3 外へのメールが、全部返ってくる

> 社員から：「取引先に送ったメールが返ってきた。エラーは 550 #5.1.0 Address rejected.」。外からのメールは届いている。担当のメモ：「ESA を入れ直したときに、送信元グループを初期の形に戻した」

ヒント：MAIL01 からの接続が、mail_logs でどの送信元グループ（SG）になっているかを見ます。

### 246-4 取引先のメールだけ、断られる

> 取引先の田中さんから：「御社にだけメールが送れない。エラーは 554 Your access to this mail system has been rejected …」。ほかの会社には送れている。セキュリティの担当のメモ：「先週、迷惑メールの多い 198.51.100.0/24 を止めた」

ヒント：mail_logs の ICID の行の SG と SBRS、HAT の BLOCKED_LIST、Talos の評価を見ます。

### 246-5 ESA を入れたのに、スパムが届く

> 社員から：「cheap-deals.example からの迷惑メールが、いまも MAIL01 に届く」。ESA の Message Tracking には、そのメールがない。ネットワークの担当のメモ：「MAIL01 は予備の受け口として残してある」

ヒント：PUB-DNS の MX と、HQ-RT の NAT、MAIL01 の maillog の connect from（どこから来たか）を見ます。

### 直したあとの確認

申告ごとの確認（5 つの申告の確認の手順と期待する結果）は「試験項目一覧\_SecureEmail.xlsx」のお題 246 のシートにあります。どの障害でも、最後に PARTNER から yamada@minato.example に届き、SPAMMER が 554 で断られ、MAIL01 から tanaka@partner.example に届くことを確かめます。
