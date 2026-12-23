## 解答例 お題 240 オンプレミスの AD を Microsoft 365 につなぐ

出力はシミュレーターのものです（時刻・Request Id・TXT の値はラボ用の値です）。M365（テナント）の操作は、M365 をクリックして右に出る「管理センター」の画面で行います。PC のサインインは、PC01・PC02 をクリックして右に出る「ブラウザー（Microsoft Edge）」の欄で行います。

### 1. いま

PC01 のブラウザー（tanaka@minato.example）：

```
Hmmm… can't reach this page

login.microsoftonline.com took too long to respond.
ERR_CONNECTION_TIMED_OUT
```

PC02 のブラウザー（tanaka@minato.example）：

```
Sign in
tanaka@minato.example
This username may be incorrect. Make sure you typed it correctly. Otherwise, contact your admin.
```

PC01 は HQ-RT の ACL-PC-OUT で止まり、PC02 は届くがテナントにユーザーがいません（50034）。DC01 の Entra Connect はスケジューラーが止まっています（`Get-ADSyncScheduler` の `SyncCycleEnabled : False`）。

### 2. ドメインを追加して確認する

M365 の ドメイン タブ：「minato.example」を入れて［ドメインの追加］。TXT レコードが出ます（値はテナントとドメインで決まります。このサンドボックスでは MS=ms26918988）。そのまま［確認］すると、まだ登録していないので「TXT レコード MS=ms… が見つかりません」です。

PUB-DNS の PowerShell：

```
PS C:\Users\Administrator> Add-DnsServerResourceRecord -ZoneName minato.example -Name "@" -Txt -DescriptiveText "MS=ms26918988"
PS C:\Users\Administrator> Get-DnsServerResourceRecord -ZoneName minato.example -RRType Txt

HostName RecordType Type Timestamp TimeToLive RecordData
-------- ---------- ---- --------- ---------- ----------
@        TXT        16   0         01:00:00   v=spf1 ip4:198.51.100.2 -all
@        TXT        16   0         01:00:00   MS=ms26918988
```

M365 で［確認］→「minato.example を確認しました」。状態が「確認済み」になります。

### 3. メールの DNS レコード

M365 の［DNS レコードを確認］：はじめは MX（10 mail.minato.example）・CNAME（なし）・TXT（v=spf1 ip4:198.51.100.2 -all）の 3 つがエラーです。

PUB-DNS：

```
Remove-DnsServerResourceRecord -ZoneName minato.example -Name "@" -RRType MX -Force
Add-DnsServerResourceRecord -ZoneName minato.example -Name "@" -MX -MailExchange minato-example.mail.protection.outlook.com -Preference 0
Add-DnsServerResourceRecord -ZoneName minato.example -Name autodiscover -CName -HostNameAlias autodiscover.outlook.com
Remove-DnsServerResourceRecord -ZoneName minato.example -Name "@" -RRType Txt -RecordData "v=spf1 ip4:198.51.100.2 -all" -Force
Add-DnsServerResourceRecord -ZoneName minato.example -Name "@" -Txt -DescriptiveText "v=spf1 include:spf.protection.outlook.com -all"
```

PC01 で確かめる：

```
PS C:\Users\admin> Resolve-DnsName minato.example -Type MX

Name           Type TTL  Section NameExchange                               Preference
----           ---- ---  ------- ------------                               ----------
minato.example MX   3600 Answer  minato-example.mail.protection.outlook.com 0

PS C:\Users\admin> Resolve-DnsName autodiscover.minato.example -Type CNAME

Name                        Type  TTL  Section NameHost
----                        ----  ---  ------- --------
autodiscover.minato.example CNAME 3600 Answer  autodiscover.outlook.com

PS C:\Users\admin> Resolve-DnsName minato.example -Type TXT

Name           Type TTL  Section Strings
----           ---- ---  ------- -------
minato.example TXT  3600 Answer  {MS=ms26918988}
minato.example TXT  3600 Answer  {v=spf1 include:spf.protection.outlook.com -all}
```

M365 の［DNS レコードを確認］→「DNS レコードは正しく設定されています」（3 つとも OK）。確認用の TXT（MS=ms…）は、確認が終わったら消してもかまいません。

### 4. UPN サフィックスと UPN

DC01：

```
PS C:\Users\Administrator> Set-ADForest -Identity minato.local -UPNSuffixes @{Add="minato.example"}
PS C:\Users\Administrator> Get-ADForest | Select-Object Name,UPNSuffixes

Name         UPNSuffixes
----         -----------
minato.local {minato.example}

PS C:\Users\Administrator> Get-ADUser -Filter * -SearchBase "OU=Staff,OU=Tokyo,DC=minato,DC=local" | ForEach-Object { Set-ADUser $_ -UserPrincipalName "$($_.SamAccountName)@minato.example" }
PS C:\Users\Administrator> Get-ADUser -Filter * -SearchBase "OU=Staff,OU=Tokyo,DC=minato,DC=local" | Select-Object SamAccountName,UserPrincipalName

SamAccountName UserPrincipalName
-------------- -----------------
tanaka         tanaka@minato.example
sato           sato@minato.example
suzuki         suzuki@minato.example
```

1 人ずつなら `Set-ADUser -Identity tanaka -UserPrincipalName tanaka@minato.example` です。サンドボックスの PowerShell は、文字列の `+`（`$_.SamAccountName + "@minato.example"`）に対応していないので、`"$($_.SamAccountName)@minato.example"` の形で書きます（実機ではどちらも使えます）。

### 5. 同期とライセンス

DC01：

```
PS C:\Users\Administrator> Set-ADSyncScheduler -SyncCycleEnabled $true
PS C:\Users\Administrator> Start-ADSyncSyncCycle -PolicyType Initial

Result
------
Success

PS C:\Users\Administrator> Get-ADSyncScheduler

AllowedSyncCycleInterval            : 00:30:00
CurrentlyEffectiveSyncCycleInterval : 00:30:00
CustomizedSyncCycleInterval         : 
NextSyncCyclePolicyType             : Delta
NextSyncCycleStartTimeInUTC         : 12/23/2026 4:40:53 PM
PurgeRunHistoryInterval             : 7.00:00:00
SyncCycleEnabled                    : True
MaintenanceEnabled                  : True
StagingModeEnabled                  : False
SchedulerSuspended                  : False
```

M365 の ユーザーとライセンス タブ：tanaka・sato・suzuki が @minato.example、同期元「Windows Server AD」で出ます（緊急用の管理者は「クラウド」）。ユーザーと利用場所「日本」を選んで［ライセンスを割り当て］を 3 回。利用場所がないと割り当てられません。

### 6. PC から Microsoft 365 に届くようにする

HQ-RT：

```
HQ-RT#configure terminal
HQ-RT(config)#ip access-list extended ACL-PC-OUT
HQ-RT(config-ext-nacl)#permit tcp 10.1.20.0 0.0.0.255 20.190.128.0 0.0.63.255 eq 443
HQ-RT(config-ext-nacl)#permit tcp 10.1.20.0 0.0.0.255 40.126.0.0 0.0.63.255 eq 443
HQ-RT(config-ext-nacl)#end
HQ-RT#show access-lists ACL-PC-OUT
Extended IP access list ACL-PC-OUT
    20 permit ip 10.1.20.0 0.0.0.255 10.1.0.0 0.0.255.255 (4 matches)
    30 permit tcp 10.1.20.0 0.0.0.255 20.190.128.0 0.0.63.255 eq 443
    40 permit tcp 10.1.20.0 0.0.0.255 40.126.0.0 0.0.63.255 eq 443
HQ-RT#copy running-config startup-config
```

PC01：

```
PS C:\Users\admin> Test-NetConnection login.microsoftonline.com -Port 443

ComputerName     : login.microsoftonline.com
RemoteAddress    : 20.190.151.68
RemotePort       : 443
InterfaceAlias   : Ethernet
SourceAddress    : 10.1.20.21
TcpTestSucceeded : True
```

PC01 のブラウザーでサインインすると、接続元の公開アドレスは 198.51.100.2（HQ-RT の NAT のあと）です。

### 7. 条件付きアクセス

M365 の 条件付きアクセス タブ：

- ネームド ロケーション：名前「本社」、IP 範囲「198.51.100.2/32」、信頼できる場所としてマークする → ［作成］。「支店」「203.0.113.2/32」も同じ。10.1.20.0/24 を入れると「社内のアドレスではなく、インターネットに出るときの公開アドレスを入れます」、198.51.100.1/30 を入れると「ネットワークのアドレスで入れます（198.51.100.1/30 → 198.51.100.0/30）」になります
- 新しいポリシー：名前「社外からのサインインをブロック」、除外 admin@minato.onmicrosoft.com、ネットワークの除外 本社・支店、許可「アクセスのブロック」、ポリシーの有効化「オン」（はじめは「レポート専用」で作り、確かめてからオンでもかまいません）→ ［作成］
- What If：tanaka@minato.example・192.0.2.200 →「適用されるポリシー：社外からのサインインをブロック（アクセスのブロック・オン）」。198.51.100.2 →「適用されないポリシー：社外からのサインインをブロック（理由：ネットワーク（除外した場所からのサインイン））」。admin@minato.onmicrosoft.com・192.0.2.200 →「理由：ユーザー（対象に入らないか、除外されている）」

### 8. サインインとサインイン ログ

PC01（tanaka）・PC02（sato）：

```
（シミュレーター）サインインしました。Microsoft 365 のホーム（www.office.com）が開きます
サインイン名：tanaka@minato.example
接続元の公開アドレス：198.51.100.2（ネームド ロケーション：本社）
```

M365 の サインイン ログ：状態「成功」、IP アドレス 198.51.100.2・場所 本社（PC02 は 203.0.113.2・支店）。［詳細］の条件付きアクセスは「社外からのサインインをブロック → 適用されていません」。パスワードをまちがえると、画面は「Your account or password is incorrect. If you don't remember your password, reset it now.」、ログは「失敗」・エラー コード 50126・InvalidUserNameOrPassword です。

AD で無効にしたユーザー（`Disable-ADAccount -Identity suzuki` → `Start-ADSyncSyncCycle -PolicyType Delta`）は、「Your account has been locked. Contact your support person to unlock it, then try again.」（50057）になります。`Enable-ADAccount` と同期で戻ります。

### 考えてみよう（答えの例）

1. Microsoft 365 から見えるのは、インターネットを通ってきたパケットの送信元、つまり NAT のあとのアドレスだからです。社内のアドレスは会社ごとに同じものを使うので、場所の判定には使えません。回線を 2 本にしたら、2 本目の公開アドレスもネームド ロケーション「本社」の IP 範囲に足します（足さないと、そちらの回線から出た人がブロックされます）
2. 同期したいユーザー（社員）だけをクラウドに出し、管理者・サービスのアカウント・テスト用などを出さないためです。クラウドに出るアカウントが少ないほど、乗っ取られたときの影響が小さくなります。OU で分けておくと、新しい社員を正しい OU に作るだけで同期されます（241-2 は、その逆の例です）
3. 社外でも仕事ができ、パスワードが漏れても多要素認証で止められます。気をつけることは、ユーザーが多要素認証（Microsoft Authenticator など）を登録しておくこと、緊急用の管理者を除外すること、はじめはレポート専用で影響を見ることです
4. TTL のあいだ、ほかの DNS サーバーに前の MX が残るからです。前もって TTL を短くしておくと、切り替えのあと、早く新しい MX に変わります

### 変更課題

M365 の 条件付きアクセス タブ：名前「社外からのサインインに多要素認証」、除外 admin@minato.onmicrosoft.com、ネットワークの除外 本社・支店、許可「多要素認証を要求する」、ポリシーの有効化「レポート専用」→ ［作成］。What If（tanaka@minato.example・192.0.2.200）で 2 つのポリシーが「適用される」に出ます（多要素認証はレポート専用）。

新しいポリシーで［オンにする］、「社外からのサインインをブロック」で［オフにする］。もう一度 What If で、多要素認証のポリシーがオンでかかり、ブロックはオフ。PC01 からのサインインは成功のままで、ログの条件付きアクセスには「社外からのサインインに多要素認証 → 適用されていません」だけが出ます（オフのポリシーは出ません）。

## 解答例 お題 241 障害対応 Microsoft 365

### 241-1 支店の PC から Microsoft 365 にサインインできない

PC02 のブラウザー：

```
You cannot access this right now

Your sign-in was successful but does not meet the criteria to access this resource. For example, you might be signing in from a browser, app, or location that is restricted by your admin.

More details
Error Code: 53003
Request Id: f48e4814-1674-2e39-760b-04e88a32e0f9
Correlation Id: 1406b077-e02b-29e3-3f76-98c11c1ad682
Timestamp: 2026-12-23T16:10:57Z
IP address: 203.0.113.2
Device platform: Windows 10
Device state: Unregistered
```

M365 の サインイン ログ：状態「失敗」・エラー コード 53003、IP アドレス 203.0.113.2・場所 JP（ネームド ロケーションに入っていない）。［詳細］の失敗の理由は「BlockedByConditionalAccess - Access has been blocked by Conditional Access policies. The access policy does not allow token issuance.」、条件付きアクセスは「社外からのサインインをブロック → 失敗」。ネームド ロケーション「支店」の IP 範囲は 203.0.113.6/32（前の回線のアドレス）のままです。What If（203.0.113.2）でもポリシーがかかります。

原因：支店の回線を切り替えて公開アドレスが 203.0.113.2 になったのに、ネームド ロケーションを直していない。

直し方：「支店」の IP 範囲を 203.0.113.2/32 にして［名前が同じ場所を保存］。PC02 でサインイン → 成功、ログの場所は「支店」。

### 241-2 新しく入った高橋さんが Microsoft 365 にサインインできない

PC01 のブラウザーは「This username may be incorrect. …」（50034）。M365 のユーザーの一覧に高橋さんがいません。

```
PS C:\Users\Administrator> Get-ADUser -Identity takahashi | Select-Object DistinguishedName,UserPrincipalName,Enabled

DistinguishedName                            UserPrincipalName        Enabled
-----------------                            -----------------        -------
CN=Takahashi Ken,CN=Users,DC=minato,DC=local takahashi@minato.example True
```

原因：高橋さんのアカウントを、既定の CN=Users に作った。Entra Connect の同期の範囲（OU=Staff,OU=Tokyo）の外なので、同期されない。

直し方：

```
PS C:\Users\Administrator> Move-ADObject -Identity "CN=Takahashi Ken,CN=Users,DC=minato,DC=local" -TargetPath "OU=Staff,OU=Tokyo,DC=minato,DC=local"
PS C:\Users\Administrator> Start-ADSyncSyncCycle -PolicyType Delta

Result
------
Success
```

M365 に takahashi@minato.example が出て、サインインできます。そのままだと「（シミュレーター）ライセンスが割り当てられていないので、Outlook・Teams などのアプリは使えません」なので、ライセンス（利用場所 日本）を割り当てます。

### 241-3 鈴木さんだけ、会社のメール アドレスでサインインできない

PC01 のブラウザーは「This username may be incorrect. …」（50034）。M365 のユーザーの一覧で、鈴木さんは suzuki@minato.onmicrosoft.com（同期元 Windows Server AD・ライセンスあり）です。

```
PS C:\Users\Administrator> Get-ADUser -Identity suzuki | Select-Object UserPrincipalName

UserPrincipalName
-----------------
suzuki@minato.local
```

原因：鈴木さんの AD の UPN が suzuki@minato.local のまま。minato.local はテナントで確認済みのドメインではないので、Entra Connect は suzuki@minato.onmicrosoft.com で同期した。

直し方：

```
PS C:\Users\Administrator> Set-ADUser -Identity suzuki -UserPrincipalName suzuki@minato.example
PS C:\Users\Administrator> Start-ADSyncSyncCycle -PolicyType Delta
```

M365 のユーザー名が suzuki@minato.example に変わり（ライセンスはそのまま）、サインインできます。

### 241-4 社外からのメールが、前のメール サーバーに届く

M365 の［DNS レコードを確認］：MX だけがエラー（今の値 10 mail.minato.example、「Exchange Online の MX がありません」）。CNAME と SPF は OK です。

```
PS C:\Users\admin> Resolve-DnsName minato.example -Type MX

Name           Type TTL  Section NameExchange        Preference
----           ---- ---  ------- ------------        ----------
minato.example MX   3600 Answer  mail.minato.example 10
```

（PC02 で実行。PC01 から 192.0.2.53 に直接聞くと、ACL-PC-OUT で止まって timeout になります。PC01 で調べるときは `-Server` を付けず、DC01 に聞きます）

原因：切り替えのときに MX を直していない。

直し方（PUB-DNS）：

```
Remove-DnsServerResourceRecord -ZoneName minato.example -Name "@" -RRType MX -Force
Add-DnsServerResourceRecord -ZoneName minato.example -Name "@" -MX -MailExchange minato-example.mail.protection.outlook.com -Preference 0
```

［DNS レコードを確認］が OK。PC02 の `Resolve-DnsName minato.example -Type MX` も minato-example.mail.protection.outlook.com になります。実機では、ほかの DNS サーバーのキャッシュに TTL（3600 秒）のあいだ前の MX が残ることがあります（サンドボックスはキャッシュを持たないので、すぐに変わります）。

### 241-5 本社の PC だけ Microsoft 365 につながらない

```
PS C:\Users\admin> Resolve-DnsName login.microsoftonline.com

Name                      Type TTL  Section IPAddress
----                      ---- ---  ------- ---------
login.microsoftonline.com A    3600 Answer  20.190.151.68

PS C:\Users\admin> Test-NetConnection login.microsoftonline.com -Port 443
WARNING: TCP connect to (20.190.151.68 : 443) failed

ComputerName     : login.microsoftonline.com
RemoteAddress    : 20.190.151.68
RemotePort       : 443
InterfaceAlias   : Ethernet
SourceAddress    : 10.1.20.21
TcpTestSucceeded : False
```

```
HQ-RT#show access-lists ACL-PC-OUT
Extended IP access list ACL-PC-OUT
    20 permit ip 10.1.20.0 0.0.0.255 10.1.0.0 0.0.255.255 (3 matches)
    30 permit tcp 10.1.20.0 0.0.0.255 40.126.0.0 0.0.63.255 eq 443
```

名前は引けるが、TCP 443 がつながりません。支店（PC02）は ACL がないので使えています。

原因：ACL-PC-OUT を整理したときに、20.190.128.0/18（login.microsoftonline.com の 20.190.151.68 が入る範囲）の行を消した。

直し方：

```
HQ-RT(config)#ip access-list extended ACL-PC-OUT
HQ-RT(config-ext-nacl)#permit tcp 10.1.20.0 0.0.0.255 20.190.128.0 0.0.63.255 eq 443
HQ-RT(config-ext-nacl)#end
HQ-RT#copy running-config startup-config
```

PC01 でサインイン → 成功。
