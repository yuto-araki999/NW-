## お題 245 本社のメールを Cisco Secure Email Gateway で守る（Talos の評価・Secure Malware Analytics）

出力はシミュレーターのものです（時刻・ICID・MID・キューの ID はラボ用の値です）。ESA の設定は、ESA をクリックして右に出る GUI の画面で行い、CLI は ESA をダブルクリックして使います。メールを送るコマンドの結果は、送った側の `grep -E "postfix/smtp\[" /var/log/maillog | tail -1` で見ています。

### 1. いま

```
[root@mx ~]# echo "hello" | mail -r tanaka@partner.example -s "before" yamada@minato.example
… to=<yamada@minato.example>, relay=mail.minato.example[203.0.113.4]:25, … dsn=2.0.0, status=sent (250 2.0.0 Ok: queued as …)
```

MX が mail.minato.example なので、取引先のメールは MAIL01 に直接届いています（ESA を通らない）。

### 2. NAT と MX

```
ip nat inside source static 10.245.10.10 203.0.113.3
```

```
PS C:\Users\Administrator> Remove-DnsServerResourceRecord -ZoneName minato.example -Name "@" -RRType MX -Force
PS C:\Users\Administrator> Add-DnsServerResourceRecordMX -ZoneName minato.example -Name "@" -MailExchange esa.minato.example -Preference 10
PS C:\Users\Administrator> Resolve-DnsName minato.example -Type MX

Name           Type TTL  Section NameExchange       Preference
----           ---- ---  ------- ------------       ----------
minato.example MX   3600 Answer  esa.minato.example 10
```

この時点で PARTNER から送ると、ESA には届きますが、RAT が空（既定は Reject）なので断られます。

```
… relay=esa.minato.example[203.0.113.3]:25, … dsn=5.1.0, status=bounced (host esa.minato.example[203.0.113.3] said: 550 #5.1.0 Address rejected. (in reply to RCPT TO command))
```

### 3. ESA の設定と Commit

GUI の順番：

1. RAT：minato.example を［Accept で足す］
2. Network の SMTP Routes：ドメイン minato.example、宛先 10.245.10.25 →［足す］
3. HAT の RELAYLIST：10.245.10.25 →［足す］
4. Incoming Mail Policies：Anti-Spam Enabled、Positively-Identified Spam「Spam Quarantine」、Anti-Virus Enabled、Advanced Malware Protection Enabled、悪いファイル「Drop Message」→［保存］

画面の上に Uncommitted Changes と出ます。このまま PARTNER から送っても、まだ 550 #5.1.0 で断られます（反映していない）。Commit Changes を押すか、CLI で：

```
esa.minato.example> commit
Please enter some comments describing your changes:
[]>
Changes committed: Thu Dec 24 07:12:35 2026
```

（このラボではコメントの入力を省略しています。）

### 4. 外からのメール

```
[root@mx ~]# echo "hello" | mail -r tanaka@partner.example -s "Q3 meeting" yamada@minato.example
… relay=esa.minato.example[203.0.113.3]:25, … dsn=2.0.0, status=sent (250 ok:  Message 203 accepted)
```

MAIL01 の yamada のメールボックスでは、Received: from esa.minato.example (esa.minato.example [10.245.10.10]) になります。Message Tracking では UNKNOWNLIST（SBRS 3.5）→ `$ACCEPTED`、配送した（10.245.10.25）。

SPAMMER（SBRS -7.8）：

```
… relay=esa.minato.example[203.0.113.3]:25, … dsn=5.0.0, status=bounced (host esa.minato.example[203.0.113.3] said: 554 Your access to this mail system has been rejected due to the sending MTA's poor reputation. If you believe that this failure is in error, please contact the intended recipient via alternate means. …)
```

悪い添付（`-a /home/tanaka/invoice_2026.exe`）：送った側は `status=sent (250 ok:  Message 204 accepted)` ですが、yamada には届きません。Message Tracking は「捨てた（AMP：悪いファイル）」、判定は AMP MALICIOUS（invoice_2026.exe）。ふつうの添付（report_q3.pdf）は届きます。

STARTUP（SBRS None）の「当選のお知らせ」（本文に「今すぐクリック」）：ALL → `$ACCEPTED`、Anti-Spam positive で Spam Quarantine に入ります。Spam Quarantine の［Release（届ける）］で yamada に届きます。

### 5. mail_logs

```
esa.minato.example> grep "SG" mail_logs
Thu Dec 24 07:12:35 2026 Info: ICID 101 ACCEPT SG UNKNOWNLIST match sbrs[-1.0:10.0] SBRS 3.5
（略）
Thu Dec 24 07:12:35 2026 Info: ICID 104 REJECT SG BLOCKED_LIST match sbrs[-10.0:-3.0] SBRS -7.8
（略）
Thu Dec 24 07:12:35 2026 Info: ICID 107 ACCEPT SG None match ALL SBRS None
Thu Dec 24 07:12:36 2026 Info: ICID 108 RELAY SG RELAYLIST match 10.245.10.25 SBRS rfc1918
```

1 通を追いかけるときは、`grep "ICID 104" mail_logs` や `grep "MID 203" mail_logs` のように番号で探します。配送の行の例：

```
Info: New SMTP DCID 55 interface 10.245.10.10 address 10.245.10.25 port 25
Info: Delivery start DCID 55 MID 208 to RID [0]
Info: Message done DCID 55 MID 208 to RID [0]
Info: MID 208 RID [0] Response '2.0.0 Ok: queued as CBD2271428'
Info: Message finished MID 208 done
```

### 6. 外へのメール

```
[root@mail ~]# postconf -e 'relayhost = [10.245.10.10]'
[root@mail ~]# systemctl reload postfix
[root@mail ~]# echo "hello" | mail -r yamada@minato.example -s "Re: Q3 meeting" tanaka@partner.example
… relay=10.245.10.10[10.245.10.10]:25, … dsn=2.0.0, status=sent (250 ok:  Message 207 accepted)
```

PARTNER の tanaka のメールボックスでは Received: from esa.minato.example (esa.minato.example [203.0.113.3])（ESA の公開アドレスから届く）。mail_logs は RELAY SG RELAYLIST。

### 7. MAIL01 の公開の NAT を外す

```
no ip nat inside source static 10.245.10.25 203.0.113.4
```

外から 203.0.113.4 に直接送ろうとしても、`status=deferred (connect to 203.0.113.4[203.0.113.4]:25: Connection timed out)` になります。最後に HQ-RT で `copy running-config startup-config`。

### 8. 故障試験（MAIL01 が止まる）

MAIL01 で `systemctl stop postfix` にして PARTNER から送ると、送った側は `status=sent (250 ok:  Message … accepted)`（ESA が受け取る）ですが、yamada には届きません。ESA の `status` は `Messages in delivery queue 1`。`systemctl start postfix` で戻し、ESA の CLI で `deliverynow` を打つと「（シミュレーター）配送待ちの 1 通を送り直しました（届いたもの 1）」、yamada に届きます（実機の ESA は、時間をおいて自分で送り直します）。

### 考えてみよう（答えの例）

1. 評価の悪い送信元のメールを、本文を受け取る前に断れるので、ESA の負担が軽く、迷惑メールの量も減ります。断られた相手には 554 が返るので、本当の相手なら別の方法で連絡できます
2. どこあてのメールでも中継するオープン リレーになり、迷惑メールの踏み台にされて、会社の IP の評価が下がります
3. よいところ：悪いファイルが社員に届かず、送った攻撃者にも止めたことが伝わりません。困るところ：本当の取引先が誤って止められたとき、相手も社員も気づきにくいです。Message Tracking で見られるようにし、問い合わせに答えられるようにします
4. その相手からのメールはアンチスパムを通さなくなります（`$TRUSTED`）。相手のサーバーが乗っ取られると、迷惑メールもそのまま届くので、入れるのは信頼できる相手のサーバーだけにし、名前や IP を狭く入れます

### 変更課題

HAT の ALLOWED_LIST に mx.partner.example を足して Commit。PARTNER から件名「FREE GIFT campaign」を送ると、Message Tracking で ALLOWED_LIST → `$TRUSTED`、Anti-Spam skipped（TRUSTED）で、yamada に届きます。

## お題 246 障害対応 Secure Email

### 246-1 外からのメールが、全部返ってくる

原因：RAT に minato.example を足したが、Commit していない（動いている設定の RAT は空のまま）。

GUI の上に Uncommitted Changes。`grep "Rejected by RAT" mail_logs` に `MID … ICID … To: <yamada@minato.example> Rejected by RAT`。直す：Commit Changes（CLI の `commit`）。PARTNER から送ると `status=sent (250 ok:  Message … accepted)`。報告：ESA の設定は、変えたら Commit まで行う。

### 246-2 取引先のメールが届かない（返っても来ない）

原因：SMTP Routes の宛先が 10.245.10.52（25 と 52 の入れ替え）。ESA は受け取って 250 を返したあと、MAIL01 に渡せず、配送待ちにためている。

mail_logs：`New SMTP DCID … address 10.245.10.52 port 25` と、つながらない行（（シミュレーター）… 配送待ちにする）。Message Tracking は「配送待ち」。直す：SMTP Routes で minato.example → 10.245.10.25 に入れ直して Commit、CLI で `deliverynow`（たまっていたメールを送り直す。このラボでは「届いたもの 1」）。yamada に届きます。

### 246-3 外へのメールが、全部返ってくる

原因：HAT の RELAYLIST が空。MAIL01（10.245.10.25）からの接続が ALL（`$ACCEPTED`）になり、外のドメイン partner.example は RAT にないので断られる。

```
… relay=10.245.10.10[10.245.10.10]:25, … dsn=5.1.0, status=bounced (host 10.245.10.10[10.245.10.10] said: 550 #5.1.0 Address rejected. (in reply to RCPT TO command))
```

mail_logs は `ICID … ACCEPT SG None match ALL SBRS rfc1918`。直す：RELAYLIST に 10.245.10.25 を足して Commit。もう一度送ると RELAY SG RELAYLIST で中継され、`status=sent` になります。

### 246-4 取引先のメールだけ、断られる

原因：BLOCKED_LIST に 198.51.100.0/24 が足されていて、評価のよい取引先（198.51.100.25、SBRS 3.5）も含まれた。

mail_logs は `ICID … REJECT SG BLOCKED_LIST match 198.51.100.0/24 SBRS 3.5`。直す：BLOCKED_LIST から 198.51.100.0/24 を外して Commit（評価の悪い送信元は sbrs[-10.0:-3.0] で止まる。止めたい相手が決まっているときは、その IP だけを入れる）。取引先のメールが届きます。

### 246-5 ESA を入れたのに、スパムが届く

原因：minato.example の MX に予備の mail.minato.example（優先度 20）が残り、HQ-RT の MAIL01 の静的 NAT（203.0.113.4）も残っていた。迷惑メールのサーバーは予備の MX を狙って、ESA を通らずに MAIL01 に届けていた。

```
PS C:\Users\Administrator> Resolve-DnsName minato.example -Type MX
（esa.minato.example 10 と mail.minato.example 20 の 2 つ）
```

MAIL01 の maillog には、SPAMMER（192.0.2.66）からの直接の connect from。直す：PUB-DNS で予備の MX を消す（`Remove-DnsServerResourceRecord -ZoneName minato.example -Name "@" -RRType MX -RecordData "20 mail.minato.example." -Force`）、HQ-RT で `no ip nat inside source static 10.245.10.25 203.0.113.4`。SPAMMER からの直接の配送は `status=deferred（Connection timed out）` になります。報告：ESA を入れたら、ESA を通らない受け口（MX と NAT）を残さない。
