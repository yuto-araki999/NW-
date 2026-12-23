## Microsoft 365・Microsoft Entra ID（お題 240・241）で使う画面とコマンド

M365（テナント）はクラウドのサービスなので、コンソールはありません。M365 をクリックすると、右に「管理センター」の画面が出ます（実際の Microsoft 365 管理センターと Microsoft Entra 管理センターを、1 つにまとめて簡単にした画面です。項目の名前は実機に合わせていますが、並びや見た目はちがいます）。PC からのサインインは、Windows の PC をクリックして右に出る「ブラウザー（Microsoft Edge）」の欄で行います。オンプレミスの側（AD・Entra Connect・DNS）は Windows Server の PowerShell で操作します。

管理センターの画面（M365）：

| タブ | できること |
| --- | --- |
| 概要 | テナント名・テナント ID・最初のドメイン・既定のドメイン・ユーザー数・ライセンスの数・Entra Connect の同期（前回の同期の時刻）・パスワード ハッシュ同期 |
| ドメイン | ドメインの追加（確認用の TXT レコード MS=ms… が出る）・［確認］・［既定にする］・［DNS レコードを確認］（MX・autodiscover の CNAME・SPF の TXT が正しいか）・削除 |
| ユーザーとライセンス | ユーザーの一覧（表示名・ユーザー名・同期元 Windows Server AD／クラウド・ライセンス・サインイン）、ライセンスの割り当て（利用場所を選ぶ）・外す、クラウドのユーザーのサインインのブロック、削除済みのユーザー |
| 条件付きアクセス | ネームド ロケーション（IP 範囲・信頼できる場所）の作成・保存・削除、ポリシーの作成（除外するユーザー・除外する場所・アクセスのブロック／多要素認証を要求する・オン／レポート専用／オフ）・状態の変更・削除、What If（ユーザーと IP アドレスで、かかるポリシーとかからない理由） |
| サインイン ログ | 日時・ユーザー・アプリ・IP アドレス（NAT のあとの公開アドレス）・場所（ネームド ロケーション、入らなければ JP）・状態・エラー コード。［詳細］で失敗の理由・条件付きアクセスの結果・Request Id・Correlation Id・端末 |

PC のブラウザー（Windows の PC）：

| 画面に出ること | 意味 |
| --- | --- |
| （シミュレーター）サインインしました … 接続元の公開アドレス … | 成功。ネームド ロケーションに入っていれば名前も出る。ライセンスがないと、その注記も出る |
| This username may be incorrect. Make sure you typed it correctly. Otherwise, contact your admin. | 50034：そのユーザー名のユーザーがテナントにいない |
| Your account or password is incorrect. If you don't remember your password, reset it now. | 50126：パスワードがちがう |
| Your account has been locked. Contact your support person to unlock it, then try again. | 50057：アカウントが無効 |
| You cannot access this right now … Error Code: 53003 … IP address: … | 53003：条件付きアクセスでブロック。IP address は NAT のあとの公開アドレス |
| Hmmm… can't reach this page … took too long to respond. ERR_CONNECTION_TIMED_OUT | login.microsoftonline.com に TCP 443 がつながらない（ACL・ファイアウォール・経路） |
| Hmmm… can't reach this page … DNS_PROBE_FINISHED_NXDOMAIN | 名前が引けない（DNS にない） |

Entra Connect（Entra Connect を入れたサーバー。お題 240 では DC01）：

| コマンド | すること |
| --- | --- |
| Get-ADSyncScheduler | スケジューラーの状態（AllowedSyncCycleInterval・CurrentlyEffectiveSyncCycleInterval・NextSyncCyclePolicyType・NextSyncCycleStartTimeInUTC・SyncCycleEnabled・StagingModeEnabled など） |
| `Set-ADSyncScheduler -SyncCycleEnabled $true`（`$false`） | スケジューラーを有効にする（止める） |
| Start-ADSyncSyncCycle -PolicyType Delta | 変わったところだけ、すぐに同期（「Result」「Success」）。Initial は全部を同期 |

実機は 30 分ごとに自動で同期します。サンドボックスは自動では同期しないので、Start-ADSyncSyncCycle で同期させます。Start-ADSyncSyncCycle の Success は「同期を始めた」という意味で、テナントに届いたかは管理センターの「前回の同期」で確かめます。スケジューラーを止めたまま Start-ADSyncSyncCycle を使うと、サンドボックスは同期せず注記を出します（この状態の実機の動きは確かめていません）。

AD（ドメイン コントローラー）：

| コマンド | すること |
| --- | --- |
| Get-ADForest \| Select-Object Name,UPNSuffixes | フォレストの UPN サフィックス |
| Set-ADForest -Identity minato.local -UPNSuffixes @{Add="minato.example"} | UPN サフィックスを足す（Remove で消す・Replace で置きかえる） |
| Set-ADUser -Identity tanaka -UserPrincipalName tanaka@minato.example | ユーザーの UPN を変える |
| `Get-ADUser -Filter * -SearchBase "OU=…" \| ForEach-Object { Set-ADUser $_ -UserPrincipalName "$($_.SamAccountName)@minato.example" }` | OU の全員の UPN を変える |
| Get-ADUser -Identity takahashi \| Select-Object DistinguishedName,UserPrincipalName,Enabled | ユーザーの場所（OU）・UPN・有効か |
| Move-ADObject -Identity "CN=…,CN=Users,DC=…" -TargetPath "OU=Staff,OU=Tokyo,DC=…" | ユーザーをほかの OU に移す（同期の範囲に入れる） |
| Disable-ADAccount・Enable-ADAccount -Identity suzuki | アカウントを無効・有効にする（同期すると、クラウドも同じになる） |

DNS（PUB-DNS などの Windows Server の DNS）：

| コマンド | すること |
| --- | --- |
| Add-DnsServerResourceRecord -ZoneName minato.example -Name "@" -Txt -DescriptiveText "MS=ms…" | TXT レコード（ドメインの確認・SPF） |
| Add-DnsServerResourceRecord -ZoneName minato.example -Name "@" -MX -MailExchange minato-example.mail.protection.outlook.com -Preference 0 | MX レコード |
| Add-DnsServerResourceRecord -ZoneName minato.example -Name autodiscover -CName -HostNameAlias autodiscover.outlook.com | CNAME レコード |
| Get-DnsServerResourceRecord -ZoneName minato.example -RRType Txt（Mx・CName） | レコードの一覧 |
| Remove-DnsServerResourceRecord -ZoneName minato.example -Name "@" -RRType Txt -RecordData "…" -Force | レコードを消す（サンドボックスでは、RecordData を付けないと、その名前・種類のレコードをすべて消す） |

PC（Windows）で確かめる：

| コマンド | すること |
| --- | --- |
| Resolve-DnsName login.microsoftonline.com | サインイン先の名前が引けるか |
| Resolve-DnsName minato.example -Type MX（TXT）・Resolve-DnsName autodiscover.minato.example -Type CNAME | メールのレコード（MX は NameExchange と Preference、TXT は Strings、CNAME は NameHost） |
| Test-NetConnection login.microsoftonline.com -Port 443 | TCP 443 がつながるか（TcpTestSucceeded）。login.microsoftonline.com は ping には答えません |

ネットワークの側：ルーターの `show access-lists`（許可した宛先とヒット数）・`show ip nat translations`（PC のアドレスが、どの公開アドレスに変わっているか）。Microsoft 365 の通信は、Microsoft が公開している URL と IP アドレスの一覧で許可します（お題 240 は例として、サインイン先の 20.190.128.0/18 と 40.126.0.0/18 だけを使います）。
