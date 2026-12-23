## Cisco Secure Email Gateway（お題 245・246）で使う画面とコマンド

ESA（Cisco Secure Email Gateway。前の名前は Email Security Appliance）をクリックすると、右に「Secure Email Gateway の GUI」の画面が出ます（実際の GUI を簡単にした画面です。項目の名前は実機に合わせていますが、並びや見た目はちがいます）。ESA をダブルクリックすると CLI です。

GUI の画面（ESA）：

| タブ | できること |
| --- | --- |
| 上の帯 | Uncommitted Changes（反映していない変更がある）／No Changes Pending。Commit Changes で反映、Abandon Changes で取り消す |
| 概要 | ホスト名・IP・リスナー・受け取ったメッセージの数・配送待ちの数・隔離の数 |
| Network | Listeners（受け口。このラボは IncomingMail の 1 つ、TCP 25）・SMTP Routes（ドメイン → 宛先のサーバー）の追加と削除 |
| HAT | 送信元グループ（RELAYLIST・ALLOWED_LIST・BLOCKED_LIST・SUSPECTLIST・UNKNOWNLIST・ALL）と Mail Flow Policy。送信元（IP・CIDR・名前）の追加と削除 |
| RAT | 受け取るあて先のドメイン（Accept／Reject）。All Recipients は Reject |
| Incoming Mail Policies | Default Policy：Anti-Spam（スパムの扱い：Deliver・Spam Quarantine・Drop など）・Anti-Virus・Advanced Malware Protection（悪いファイルの扱い） |
| Message Tracking | メッセージを送信元・あて先・件名で探す：ICID・MID・送信元グループ・判定・配送先・配送の結果 |
| Spam Quarantine | 隔離されたメッセージ。Release（届ける）・Delete |
| Talos | 送信元の IP ごとの SBRS（このラボの値） |

覚えておくこと：

- 設定は Commit するまで動きに反映されません
- HAT は上から順に見て、最初に当たった送信元グループになります。SBRS は Talos が送信元の IP につけた評価（-10.0〜+10.0。ないと None、プライベート アドレスは rfc1918）です（Cisco の文書 214631）
- RAT の初めの形は全部 Reject です。会社のドメインを Accept で足します。RAT で断ると「550 #5.1.0 Address rejected.」（Cisco の文書 215912）
- SBRS で接続を断ると「554 Your access to this mail system has been rejected due to the sending MTA's poor reputation. …」（Cisco の文書 200436）
- 社内のメール サーバーは RELAYLIST（`$RELAYED`）に入れます。`$RELAYED` では RAT を見ません

CLI（ESA）：

| コマンド | すること・見ること |
| --- | --- |
| tail mail_logs [行数] | mail_logs の最後の行（実機は Ctrl-C まで出し続ける。このラボは最後の行を出して止まる） |
| grep "文字" mail_logs | mail_logs から探す。`grep "ICID 101" mail_logs`・`grep "MID 203" mail_logs`・`grep "SG" mail_logs`・`grep "Rejected by RAT" mail_logs` |
| commit | 変更を反映する（GUI の Commit Changes と同じ） |
| clearchanges | 反映していない変更を取り消す |
| deliverynow | 配送待ちのメールを、いま送り直す |
| status | 受け取った数・配送待ちの数・反映していない変更があるか |
| version・help | 版・このラボで使えるコマンドの一覧 |

mail_logs の読み方：

- `New SMTP ICID n interface … address 送信元 reverse dns host …`：送信元がつないできた
- `ICID n ACCEPT SG 送信元グループ match 当たった条件 SBRS 評価`：どの送信元グループになったか（REJECT は断った、RELAY は中継）
- `Start MID m ICID n`・`MID m ICID n From: <…>`・`MID m ICID n RID 0 To: <…>`：メッセージ（`… Rejected by RAT` は RAT で断った）
- `MID m using engine: CASE spam positive／negative`・`MID m antivirus negative`：アンチスパム・アンチウイルス
- `New SMTP DCID d … address 宛先 port 25`・`Delivery start DCID d MID m`・`MID m RID [0] Response '…'`・`Message finished MID m done`：配送

Linux（Postfix）のサーバー（MAIL01・PARTNER・STARTUP・SPAMMER）：

| コマンド | すること・見ること |
| --- | --- |
| echo "本文" \| mail -r 送り主 -s "件名" あて先 | メールを送る（`-a ファイル` で添付） |
| grep -E "postfix/smtp\[" /var/log/maillog \| tail -1 | 送った結果：relay=（どこに渡したか）・dsn・status（sent・bounced・deferred）と相手の返事 |
| tail /var/log/maillog | 受け取った側：connect from（どこから来たか） |
| grep -E "^(From \|Subject:\|Received: from)" /var/spool/mail/ユーザー | 届いたメール（Received: from で、どこを通って来たか） |
| postconf -e 'relayhost = [10.245.10.10]' → systemctl reload postfix | 外へのメールを ESA に中継してもらう |

PUB-DNS（Windows の DNS）：`Resolve-DnsName minato.example -Type MX`・`Add-DnsServerResourceRecordMX -ZoneName minato.example -Name "@" -MailExchange esa.minato.example -Preference 10`・`Remove-DnsServerResourceRecord -ZoneName minato.example -Name "@" -RRType MX -RecordData "20 mail.minato.example." -Force`。HQ-RT：`ip nat inside source static 10.245.10.10 203.0.113.3`・`show ip nat translations`。

（シミュレーター）Talos の評価はこのラボの値で、アンチスパムはキーワードで判定するラボのエンジン、AMP は Secure Endpoint のお題と同じ架空の検体で判定します（本物のマルウェアや EICAR の文字列は使っていません）。Commit・解析・配送はすぐ終わります。Outgoing Mail Policies・Content Filters・DLP・DKIM／SPF／DMARC・TLS・LDAP・クラスターは入れていません。mail_logs の行は Cisco の文書の例の形にそろえ、形を確かめられなかった行には（シミュレーター）を付けています。
