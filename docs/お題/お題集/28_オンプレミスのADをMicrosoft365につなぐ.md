# オンプレミスの AD を Microsoft 365 につなぐ（Entra Connect と条件付きアクセス）

Microsoft 365 は、メール（Exchange Online）・Teams・ファイル（SharePoint・OneDrive）などをクラウドで使うサービスです。だれがサインインできるかは Microsoft Entra ID（前の名前は Azure AD）が決めます。会社にすでに Active Directory（AD）があるときは、Microsoft Entra Connect で AD のユーザーを Entra ID に同期して、同じユーザー名とパスワードで使えるようにします。ネットワークの担当から見ると、「社内の PC からクラウドのサインイン先（login.microsoftonline.com）に届くか」「インターネットに出るときの公開アドレスがどれか」「DNS のレコードが正しいか」が仕事になります。このお題では、オンプレミスの AD を Microsoft 365 につなぎ、条件付きアクセスで社外からのサインインを止めます。構築のお題 249、障害対応のお題 250（250-1〜250-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_Microsoft365.xlsx」（Excel、お題ごとのシート）にまとめています。設定を決めるときは「Microsoft 365 設定シート.xlsx」（書きこみ用。シートは 使い方・ドメインと DNS・ユーザーと同期・条件付きアクセス・作業の手順）を使います。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 249 オンプレミスの AD を Microsoft 365 につなぐ | カスタム ドメインの確認（TXT）、Exchange Online の DNS レコード、UPN サフィックス、Entra Connect の同期、ライセンス、PC からの通信（ACL・NAT）、ネームド ロケーションと条件付きアクセス | Microsoft 365・Microsoft Entra ID、Microsoft Entra Connect（ADSync）、Windows Server（AD・DNS）、Catalyst（ACL・NAT） | ★★★ | 2 時間 |
| 250 障害対応 Microsoft 365 | お題 249 を終えた会社に起きた 5 つの障害 | ネームド ロケーションと NAT のアドレス、同期の範囲（OU）、UPN サフィックス、MX レコード、ACL | ★★★ | 1.5 時間 |

## Microsoft 365 と Entra ID のしくみ

### テナントとドメイン

- 会社で契約した Microsoft 365 の入れ物を「テナント」と言います。テナントには、はじめから `会社名.onmicrosoft.com` のドメイン（最初のドメイン）があります（このお題では minato.onmicrosoft.com）
- 会社のドメイン（minato.example）を使うには、テナントに「カスタム ドメイン」として追加し、持ち主であることを確認します。管理センターが出す TXT レコード（`MS=ms` と 8 けたの数字）を、そのドメインの DNS に登録して［確認］します
- `.local` のように、インターネットで持てないドメインは追加できません

### メールの DNS レコード（Exchange Online）

| 種類 | 名前 | 値 | すること |
| --- | --- | --- | --- |
| MX | @ | 0 minato-example.mail.protection.outlook.com | 社外からのメールの届け先（値は、ドメインの . を - にしたもの ＋ .mail.protection.outlook.com） |
| CNAME | autodiscover | autodiscover.outlook.com | Outlook がメールの設定を自動で見つける |
| TXT | @ | v=spf1 include:spf.protection.outlook.com -all | SPF（このドメインのメールを送ってよいサーバー）。1 つのドメインに SPF の TXT は 1 つだけ |

MX が複数あるときは、優先度の数字が小さいほうにメールが届きます。前のメール サーバーの MX を残すと、メールがそちらに届くことがあります。

### 同期（Microsoft Entra Connect）

- Entra Connect は、AD のユーザーを Entra ID に写すソフトです。社内のサーバー（このお題では DC01）に入れます。同期するのは、決めた OU（同期の範囲）の中のユーザーだけです
- 同期は 30 分ごとに自動で動きます（スケジューラー）。すぐに同期するときは `Start-ADSyncSyncCycle -PolicyType Delta`（変わったところだけ）、はじめての同期や設定を変えたあとは `-PolicyType Initial`（全部）
- クラウドのユーザー名（UPN）は、AD の UPN（`ユーザー@サフィックス`）がそのまま使われます。ただし、サフィックスがテナントで確認済みのドメインでないと、`ユーザー@会社名.onmicrosoft.com` に置きかわります。AD のドメインが minato.local のときは、AD に UPN サフィックス minato.example を足して、ユーザーの UPN を変えてから同期します
- パスワード ハッシュ同期で、AD のパスワードでクラウドにもサインインできます（実機は約 2 分ごと。サンドボックスは同期のときにまとめて写します）
- 同期したユーザーの名前・UPN・有効／無効は、AD で変えます（クラウドの画面では変えません）

### サインインと条件付きアクセス

- PC のブラウザーは、login.microsoftonline.com に HTTPS（TCP 443）でつなぎます。社内の ACL やファイアウォールで、この宛先を許可しておきます（Microsoft は、許可する URL と IP アドレスの一覧を公開しています。このお題では例として、サインイン先の 20.190.128.0/18 と 40.126.0.0/18 だけを使います）
- 条件付きアクセスは「この人が、この場所から、このアプリを使うなら、こうする（ブロック・多要素認証）」の決まりです。場所は「ネームド ロケーション」（IP 範囲）で決めます
- 場所の判定に使うのは、PC のアドレス（10.1.20.21 など）ではなく、インターネットに出るときの公開アドレス（NAT のあとのアドレス）です
- ポリシーは「レポート専用」で作ると、止めずにサインイン ログに結果だけが残ります。What If で、ある人・ある IP アドレスのときにどのポリシーがかかるかを確かめられます
- 緊急用の管理者（このお題では admin@minato.onmicrosoft.com）は、ポリシーから除外しておきます（設定をまちがえても、管理者が入れなくならないように）

### おもなエラー（サインインの画面とサインイン ログ）

| コード | 画面の言葉 | よくある原因 |
| --- | --- | --- |
| 50034 | This username may be incorrect. Make sure you typed it correctly. Otherwise, contact your admin. | そのユーザー名のユーザーがテナントにいない（同期されていない・UPN がちがう） |
| 50126 | Your account or password is incorrect. If you don't remember your password, reset it now. | パスワードのまちがい |
| 50057 | Your account has been locked. Contact your support person to unlock it, then try again. | アカウントが無効（AD で無効にして同期した） |
| 53003 | You cannot access this right now（Your sign-in was successful but does not meet the criteria to access this resource. …） | 条件付きアクセスのポリシーでブロック。画面の More details に IP address が出る |

ブラウザーが login.microsoftonline.com に届かないときは、Edge の「Hmmm… can't reach this page」になります（名前が引けない：DNS_PROBE_FINISHED_NXDOMAIN、TCP がつながらない：ERR_CONNECTION_TIMED_OUT）。

### サンドボックスでの操作

- M365（テナント）をクリックすると、右に「管理センター」の画面が出ます。タブは 概要・ドメイン・ユーザーとライセンス・条件付きアクセス・サインイン ログ（実際の Microsoft 365 管理センターと Microsoft Entra 管理センターを、1 つにまとめて簡単にした画面です）
- Windows の PC（PC01・PC02）をクリックすると、右に「ブラウザー（Microsoft Edge）」の欄が出ます。メールとパスワードを入れて［Microsoft 365 にサインイン］
- Entra Connect のコマンド（Get-ADSyncScheduler・Set-ADSyncScheduler・Start-ADSyncSyncCycle）は、DC01 の PowerShell で使います
- サンドボックスでは、同期は自動では動きません（Start-ADSyncSyncCycle で同期します）。DNS のキャッシュも持たないので、レコードを直すとすぐに新しい値になります（実機は TTL のあいだ、前の値が残ることがあります）
- login.microsoftonline.com は ping に答えません（実機と同じ）。届くかどうかは `Test-NetConnection login.microsoftonline.com -Port 443` で確かめます

## お題 249 オンプレミスの AD を Microsoft 365 につなぐ

湊ネットワークスは、メールとファイルを Microsoft 365 に移します。テナント（M365）は契約済みです（Microsoft 365 Business Standard 25 個。最初のドメインは minato.onmicrosoft.com、緊急用の管理者 admin@minato.onmicrosoft.com）。本社には DC01（Windows Server 2022、AD のドメイン minato.local）と PC01、支店には PC02 があります。DC01 には Microsoft Entra Connect を入れてあり、同期の範囲は OU=Staff,OU=Tokyo です（インストールの最後で「同期を開始する」を外したので、スケジューラーは止まっています）。会社のドメイン minato.example の DNS は PUB-DNS（DNS ホスティングの代わりの Windows Server）です。

### 機器と配線

| 機器 | ポート | つながる先 | アドレス |
| --- | --- | --- | --- |
| INET（インターネット） | Gi0/0・Gi0/1・Gi0/2・Gi0/3 | HQ-RT・BR-RT・PUB-DNS・M365 | 198.51.100.1/30・203.0.113.1/30・192.0.2.1/24・20.190.151.65/27 |
| HQ-RT（本社） | Gi0/0 | INET | 198.51.100.2/30（NAT の外側。本社の公開アドレス） |
| HQ-RT | Gi0/1・Gi0/2 | DC01・PC01 | 10.1.10.1/24（サーバー）・10.1.20.1/24（PC。ACL-PC-OUT を in） |
| BR-RT（支店） | Gi0/0・Gi0/1 | INET・PC02 | 203.0.113.2/30（支店の公開アドレス）・10.2.20.1/24 |
| DC01 | Ethernet0 | HQ-RT | 10.1.10.11（AD minato.local・DNS。転送先 192.0.2.53。Entra Connect） |
| PC01 | Ethernet0 | HQ-RT | 10.1.20.21（Windows 11。DNS は DC01。ドメイン参加） |
| PC02 | Ethernet0 | BR-RT | 10.2.20.21（Windows 11。DNS は 192.0.2.53） |
| PUB-DNS | Ethernet0 | INET | 192.0.2.53（minato.example と microsoftonline.com のゾーン） |
| M365（テナント） | Ethernet0 | INET | 20.190.151.68（login.microsoftonline.com） |

| AD のユーザー（OU=Staff,OU=Tokyo,DC=minato,DC=local） | 表示名 | いまの UPN |
| --- | --- | --- |
| tanaka | 田中 太郎 | tanaka@minato.local |
| sato | 佐藤 花子 | sato@minato.local |
| suzuki | 鈴木 一郎 | suzuki@minato.local |

パスワードは 3 人とも Mk#Pass2026（ラボ用）。緊急用の管理者は admin@minato.onmicrosoft.com／Minato#Adm1n。HQ-RT・BR-RT は enable のパスワードなし。

PUB-DNS の minato.example には、前のメール サーバーのレコード（mail A 198.51.100.2、MX 10 mail.minato.example、SPF の TXT v=spf1 ip4:198.51.100.2 -all）があります。

### 要件

- M365：ドメイン minato.example を追加し、PUB-DNS に TXT レコード（画面に出る `MS=ms…`）を登録して確認する
- PUB-DNS：minato.example の MX・autodiscover の CNAME・SPF の TXT を Exchange Online のもの（上の表）にする。前のメール サーバーの MX と SPF は消す。M365 の［DNS レコードを確認］が 3 つとも OK
- DC01：フォレストに UPN サフィックス minato.example を足し、Staff の 3 人の UPN を `ユーザー@minato.example` にする
- DC01：Entra Connect のスケジューラーを有効にし、初回の同期をする。M365 に 3 人が @minato.example で出る
- M365：3 人に Microsoft 365 Business Standard を割り当てる（利用場所は日本）
- HQ-RT：ACL-PC-OUT に、PC のセグメントから Microsoft 365 のサインイン先（20.190.128.0/18・40.126.0.0/18）への TCP 443 を足す
- M365：ネームド ロケーション「本社」（198.51.100.2/32）・「支店」（203.0.113.2/32）を、信頼できる場所として作る
- M365：条件付きアクセスのポリシー「社外からのサインインをブロック」（すべてのユーザー、除外は緊急用の管理者。すべてのリソース。場所は「本社」「支店」を除外。アクセスのブロック）をオンにする
- PC01（tanaka）・PC02（sato）からサインインでき、サインイン ログの場所が本社・支店になる。What If で、社外の IP アドレス（例 192.0.2.200）のときはブロックされる

### 進める順番

1. いまを見る：PC01・PC02 のブラウザーでサインイン（PC01 は届かない、PC02 はユーザーがいない）、DC01 で `Get-ADSyncScheduler`・`Get-ADForest | Select-Object Name,UPNSuffixes`
2. M365 の ドメイン タブで minato.example を追加 → 出た TXT を PUB-DNS に `Add-DnsServerResourceRecord … -Txt -DescriptiveText "MS=ms…"` → ［確認］
3. PUB-DNS で MX・CNAME・SPF を直す → PC01 で `Resolve-DnsName`（MX・CNAME・TXT）→ M365 の［DNS レコードを確認］
4. DC01 で `Set-ADForest -UPNSuffixes @{Add="minato.example"}`、3 人の UPN を変える
5. DC01 で `Set-ADSyncScheduler -SyncCycleEnabled $true` → `Start-ADSyncSyncCycle -PolicyType Initial` → M365 の ユーザーとライセンス タブで 3 人を確かめ、ライセンスを割り当てる
6. HQ-RT の ACL-PC-OUT に 2 行を足す → PC01 で `Test-NetConnection login.microsoftonline.com -Port 443`
7. M365 の 条件付きアクセス タブで、ネームド ロケーション → ポリシー（はじめはレポート専用でもよい）→ What If → オン
8. PC01・PC02 からサインイン → サインイン ログの［詳細］で、場所と条件付きアクセスの結果を見る

### つまずきやすい点

- TXT の値は、画面に出たものをそのまま登録します（名前は @）。ドメインごと・テナントごとに値がちがいます
- SPF の TXT は、1 つのドメインに 1 つだけです。前の SPF を残したまま足すと、2 つになってエラーです
- UPN を変えずに同期すると、ユーザーは `tanaka@minato.onmicrosoft.com` になります。同期したあとでも、AD の UPN を直して同期すれば変わります
- 同期の範囲（OU=Staff,OU=Tokyo）の外にいるユーザー（CN=Users など）は、同期されません
- ネームド ロケーションには、社内のアドレス（10.1.20.0/24）ではなく、NAT のあとの公開アドレスを入れます。範囲は CIDR（1 つのアドレスなら /32）で、ネットワークのアドレスにします
- 条件付きアクセスで社外をブロックするときは、緊急用の管理者を必ず除外します。はじめはレポート専用にして、サインイン ログと What If で確かめてからオンにすると安全です
- ACL を入れた PC のセグメントからは、許可した宛先以外に出られません（PC01 から PUB-DNS に直接 DNS を聞くこともできません。PC01 の DNS は DC01 です）
- login.microsoftonline.com は ping に答えません。ping が届かなくても、TCP 443 がつながれば使えます

### 考えてみよう

答えは「解答例」タブにあります。

1. 条件付きアクセスの場所の判定で、PC のアドレス（10.1.20.21）ではなく 198.51.100.2 が使われるのはなぜでしょう。本社の回線を 2 本にして、もう 1 本の公開アドレスからも出るようにしたら、何を変えるでしょう
2. Entra Connect の同期の範囲を OU で決めるのはなぜでしょう。管理者のアカウントやサービスのアカウントを同期しないと、何がよいでしょう
3. 社外からのサインインを「ブロック」ではなく「多要素認証を要求する」にすると、何がよくて、何に気をつけるでしょう
4. メールを Exchange Online に切り替えるとき、MX を変える前に、TTL を短くしておくことがあります。なぜでしょう

### 変更課題

営業の外出が増えたので、社外からのサインインを止めるのではなく、多要素認証を求めることにしました。

- M365：ポリシー「社外からのサインインに多要素認証」（すべてのユーザー、除外は緊急用の管理者。すべてのリソース。場所は「本社」「支店」を除外。多要素認証を要求する）を、レポート専用で作る
- What If（tanaka@minato.example、192.0.2.200）で、2 つのポリシーがかかることを確かめる
- 新しいポリシーをオンにし、「社外からのサインインをブロック」をオフにする。もう一度 What If で、多要素認証のポリシーだけがオンでかかること、PC01 からのサインインには、どちらもかからないことを確かめる

### 確かめる項目

確かめる項目は「試験項目一覧\_Microsoft365.xlsx」のお題 249 のシートにあります。

## お題 250 障害対応 Microsoft 365

お題 249 を終えた会社で、5 つの障害の申告がありました。どれも、お題 249 の完成形に障害を 1 つ入れてあります。申告を読み、原因を見つけて直し、報告します。

Microsoft 365 の障害では、まずサインインの画面のエラー（コードと言葉）を見ます。そのうえで、M365 の サインイン ログ（失敗の理由・条件付きアクセスの結果・IP アドレス）、ユーザーとライセンス（ユーザー名・同期元）、ドメインの［DNS レコードを確認］、条件付きアクセスの What If を見ます。社内の側は、DC01 の `Get-ADUser`・`Get-ADSyncScheduler`、PC の `Resolve-DnsName`・`Test-NetConnection`、ルーターの `show access-lists`・`show ip nat translations` が手がかりです。

### 250-1 支店の PC から Microsoft 365 にサインインできない（本社はできる）

> 支店から：「PC02 で Microsoft 365 にサインインすると、パスワードのあとに You cannot access this right now と出て使えない。本社の人は使えている」。総務のメモ：「先月、支店のインターネット回線を新しい回線に切り替えた（BR-RT の設定も入れ替えた）」

ヒント：画面の More details の IP address と、M365 のネームド ロケーションの IP 範囲を比べます。

### 250-2 新しく入った高橋さんが Microsoft 365 にサインインできない

> 営業から：「今月入った高橋さん（takahashi）が、PC01 で takahashi@minato.example を入れると This username may be incorrect と出てサインインできない。AD のアカウントは情報システムが作ってくれて、PC へのログオンはできている」

ヒント：M365 のユーザーの一覧に高橋さんがいるか、DC01 で高橋さんがどの OU にいるかを見ます。

### 250-3 鈴木さんだけ、会社のメール アドレスでサインインできない

> 鈴木さんから：「suzuki@minato.example でサインインしようとすると This username may be incorrect と出る。田中さん・佐藤さんは同じやり方で使えている」

ヒント：M365 のユーザーの一覧で、鈴木さんのユーザー名を見ます。

### 250-4 社外からのメールが、前のメール サーバーに届く

> 取引先から：「minato.example に送ったメールが、前のメール サーバー（mail.minato.example）に届いているようだ」。情報システムのメモ：「Exchange Online への切り替えで、DNS は autodiscover と SPF だけ直した」

ヒント：M365 の［DNS レコードを確認］と、PC02 の `Resolve-DnsName minato.example -Type MX` を見ます。

### 250-5 本社の PC だけ Microsoft 365 につながらない

> 本社から：「PC01 で Microsoft 365 を開くと Hmmm… can't reach this page（ERR_CONNECTION_TIMED_OUT）になる。支店の PC02 は使えている」。ネットワークの担当のメモ：「先週、HQ-RT の ACL-PC-OUT を整理した」

ヒント：PC01 で、名前が引けるか（`Resolve-DnsName`）と、TCP 443 がつながるか（`Test-NetConnection -Port 443`）を分けて見ます。

### 直したあとの確認

申告ごとの確認（5 つの申告の確認の手順と期待する結果）は「試験項目一覧\_Microsoft365.xlsx」のお題 250 のシートにあります。どの障害でも、最後に申告した人の PC からサインインし、M365 のサインイン ログで「成功」になったことを確かめます。
