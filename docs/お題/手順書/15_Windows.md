# Windows Server の手順（お題 103・104）

Windows Server は、実機では GUI（サーバーマネージャーなどの管理ツール）でも PowerShell でも設定できます。サンドボックスには Windows の設定画面がないので PowerShell で入れ、手順ごとに「GUI では」で実機の画面の場所をそえています。PowerShell で入れておくと、同じ構成を何度でも作り直せます。

## お題 103 Windows Server の AD DS・DNS・DHCP

対象のパラシ：「お題103\_WindowsServerのADDS・DNS・DHCP\_WindowsServer2022」、「お題103\_WindowsServerのADDS・DNS・DHCP\_Windows11」。サンドボックスは PowerShell で入れます（各手順に GUI の場所もそえています）。GW-RT・EXT-DNS は対象外（GW-RT は設定済み）です。

### 作業の順番

1. **名前・アドレス・タイムゾーン**（可変\_基本・可変\_ネットワーク・共通設定のタイムゾーン）
   - 対象：DC01
   - コンピューター名：`Rename-Computer -NewName ＜コンピューター名＞`（再起動で反映）
   - IP アドレス：`New-NetIPAddress -InterfaceAlias Ethernet -IPAddress ＜IP＞ -PrefixLength ＜プレフィックス長＞ -DefaultGateway ＜GW＞`
   - DNS サーバー：`Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses ＜1 番目＞,＜2 番目＞`
   - タイムゾーン：`Set-TimeZone -Id "＜値＞"`（共通設定）
   - 反映：`Restart-Computer`
   - GUI では：サーバーマネージャー → ローカル サーバー（コンピューター名・Ethernet・タイム ゾーン）
   - このお題：DNS サーバーは最初は 127.0.0.1（自分）だけにして、DC02 ができたあとでシートの順番にする（最後の手順）
2. **役割と機能を入れる**（「可変\_役割・機能」）
   - 対象：DC01
   - 入れ方：`Install-WindowsFeature -Name ＜役割＞,＜役割＞ -IncludeManagementTools`（改行で並んだものをカンマでつなぐ）
   - 確認：`Get-WindowsFeature ＜役割＞` が \[X\]
   - GUI では：サーバーマネージャー → 管理 → 役割と機能の追加
3. **新しいフォレスト（1 台目のドメインコントローラー）**（可変\_AD DS・可変\_ドメイン・共通設定の AD DS）
   - 対象：DC01
   - 入れ方：`Install-ADDSForest -DomainName ＜ドメイン名＞ -DomainNetbiosName ＜NetBIOS 名＞ -InstallDns` → DSRM パスワードを 2 回 → 自動で再起動
   - 確認：再起動後 `Get-ADDomain`、`Get-DnsServerZone` に AD 統合のゾーン（corp… と \_msdcs…）
   - GUI では：サーバーマネージャーの旗 → このサーバーをドメイン コントローラーに昇格する（新しいフォレストを追加する）
   - ポイント：ドメイン名は社外で使っていない名前（自社のドメインのサブドメインなど）。DSRM パスワードは AD を修復するときだけ使うので、控えて保管する
4. **DNS（逆引きゾーン・フォワーダー）**（「可変\_DNSゾーン」・共通設定の DNS サーバー）
   - 対象：DC01
   - 入れ方：作り方が Install-ADDSForest のゾーンは自動でできている。逆引きの行は `Add-DnsServerPrimaryZone -NetworkId ＜ネットワーク＞/＜長さ＞ -ReplicationScope Forest`（作り方の列のとおり）。フォワーダーは `Add-DnsServerForwarder -IPAddress ＜値＞`
   - GUI では：DNS マネージャー（ゾーンの追加・サーバーのプロパティ → フォワーダー）
   - ポイント：ゾーンは AD 統合（DC どうしで自動で複製される）にする。動的更新は「セキュリティで保護された更新のみ」
5. **時刻（PDC エミュレーターを外の NTP に合わせる）**（「可変\_時刻（w32tm）」）
   - 対象：DC01（値が「−」の DC は既定のまま）
   - 入れ方：`w32tm /config /manualpeerlist:"＜NTP サーバー＞" /syncfromflags:manual /reliable:yes /update` → `Restart-Service w32time`
   - 確認：`w32tm /query /status`
   - ポイント：ドメインの時刻は PDC エミュレーターだけを外に合わせ、ほかの DC と PC はドメインの階層（domhier）で合わせる。時刻が 5 分ずれると Kerberos の認証が失敗する
6. **OU・グループ・ユーザー・パスワードポリシー**（可変\_OU・可変\_グループ・可変\_ユーザー・可変\_ドメインのパスワードポリシー）
   - 対象：DC01
   - OU：`New-ADOrganizationalUnit -Name ＜OU＞ -Path "＜親の DN＞"`（「作り方」の列のとおり。上の階層から）
   - グループ：`New-ADGroup -Name ＜グループ＞ -GroupScope ＜スコープ＞ -Path "＜OU＞"`（種類は既定の Security）
   - ユーザー：`$pw = ConvertTo-SecureString "＜初期パスワード＞" -AsPlainText -Force` → `New-ADUser -SamAccountName ＜ログオン名＞ -Name "＜名前＞" -GivenName ＜名＞ -Surname ＜姓＞ -UserPrincipalName ＜UPN＞ -Department ＜部署＞ -Path "＜OU＞" -AccountPassword $pw -Enabled $true`
   - メンバー：`Add-ADGroupMember -Identity ＜グループ＞ -Members ＜メンバー＞`
   - パスワードポリシー：`Set-ADDefaultDomainPasswordPolicy -Identity ＜ドメイン名＞ …`（値のとおり）
   - GUI では：Active Directory ユーザーとコンピューター
   - ポイント：アクセス許可はユーザーに直接ではなくグループに付ける。OU は「削除から保護」を有効のまま
7. **DHCP（AD で承認・スコープ）**（可変\_DHCP サーバー・可変\_DHCPスコープ）
   - 対象：DC01
   - 承認：`Add-DhcpServerInDC -DnsName ＜サーバーの FQDN＞ -IPAddress ＜IP＞`
   - スコープ：`Add-DhcpServerv4Scope -Name ＜名前＞ -StartRange ＜開始＞ -EndRange ＜終了＞ -SubnetMask ＜マスク＞ -LeaseDuration ＜日数＞.00:00:00`
   - 除外：`Add-DhcpServerv4ExclusionRange -ScopeId ＜スコープ ID＞ -StartRange ＜開始＞ -EndRange ＜終了＞`
   - オプション：`Set-DhcpServerv4OptionValue -ScopeId ＜スコープ ID＞ -Router ＜003＞ -DnsServer ＜006＞ -DnsDomain ＜015＞`
   - GUI では：DHCP 管理ツール（サーバーを右クリック → 承認、IPv4 → 新しいスコープ）
   - ポイント：AD で承認されていない DHCP サーバーは配らない（勝手に立てた DHCP サーバーを防ぐ仕組み）。クライアントが別のセグメントならルーターにリレー（ip helper-address）
8. **名前・アドレス・タイムゾーン**（可変\_基本・可変\_ネットワーク・共通設定のタイムゾーン）
   - 対象：DC02
   - コンピューター名：`Rename-Computer -NewName ＜コンピューター名＞`（再起動で反映）
   - IP アドレス：`New-NetIPAddress -InterfaceAlias Ethernet -IPAddress ＜IP＞ -PrefixLength ＜プレフィックス長＞ -DefaultGateway ＜GW＞`
   - DNS サーバー：`Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses ＜1 番目＞,＜2 番目＞`
   - タイムゾーン：`Set-TimeZone -Id "＜値＞"`（共通設定）
   - 反映：`Restart-Computer`
   - GUI では：サーバーマネージャー → ローカル サーバー（コンピューター名・Ethernet・タイム ゾーン）
9. **役割と機能を入れる**（「可変\_役割・機能」）
   - 対象：DC02
   - 入れ方：`Install-WindowsFeature -Name ＜役割＞,＜役割＞ -IncludeManagementTools`（改行で並んだものをカンマでつなぐ）
   - 確認：`Get-WindowsFeature ＜役割＞` が \[X\]
   - GUI では：サーバーマネージャー → 管理 → 役割と機能の追加
10. **2 台目のドメインコントローラー**（「可変\_AD DS」の DC02 の列）
    - 対象：DC02（DNS サーバーを DC01 に向けてから）
    - 入れ方：`Install-ADDSDomainController -DomainName ＜ドメイン名＞ -InstallDns -Credential (Get-Credential ＜資格情報＞)` → DSRM パスワード → 再起動
    - 確認：`repadmin /replsummary` でエラー 0、`dcdiag` が passed
    - GUI では：サーバーマネージャーの旗 → このサーバーをドメイン コントローラーに昇格する（既存のドメインにドメイン コントローラーを追加する）
    - ポイント：DC は必ず 2 台以上（1 台が止まってもログインと名前解決が続く）
11. **DC の DNS クライアントの順番**（「可変\_ネットワーク」の DNS サーバー）
    - 対象：DC01・DC02
    - 入れ方：`Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses ＜相手の DC＞,127.0.0.1`
    - ポイント：1 番目に相手、2 番目に自分（127.0.0.1）。自分だけだと、起動直後に自分の DNS がまだ動いていないときに AD が見つからない
12. **PC をドメインに参加させる**（「お題103\_…\_Windows11」の可変\_ネットワーク・可変\_ドメイン参加・共通設定）
    - 対象：PC01・PC02
    - 入れ方：`ipconfig /renew`（DHCP でアドレスと DNS を受け取る）→ `Add-Computer -DomainName ＜ドメイン＞ -OUPath "＜OU＞" -NewName ＜コンピューター名＞ -Credential ＜資格情報＞ -Restart` → 再起動後に `logon ＜ドメインのユーザー＞`（サンドボックスのサインイン）
    - 確認：`Test-ComputerSecureChannel` が True
    - GUI では：設定 → システム → バージョン情報 → ドメインまたはワークグループ（参加先の OU は選べないので、-OUPath を使うか、参加後に移す）
    - ポイント：PC の DNS は DC だけに向ける（社外の DNS を入れると AD が見つからない）

### 確認

- DC01 で `Get-ADComputer -Filter *` に DC01・DC02・PC01・PC02
- `repadmin /replsummary` でエラー 0
- PC01 で `logon MINATO\tanaka` が通り、`Resolve-DnsName` で社内と社外の名前が引ける
- お題集のお題 103 の確認項目

## お題 104 Windows Server のファイルサーバーと GPO

対象のパラシ：「お題104\_WindowsServerのファイルサーバーとGPO\_WindowsServer2022」、「お題104\_WindowsServerのファイルサーバーとGPO\_Windows11」。サンドボックスは PowerShell で入れます（各手順に GUI の場所もそえています）。DC01 はお題 103 の状態まで、PC はドメイン参加までテンプレートで済んでいます。GW-RT は対象外です。

### 作業の順番

1. **DC01：OU とドメインローカルグループ（AGDLP）**（可変\_OU の Servers・可変\_グループ の DL-… の行）
   - 対象：DC01（お題 103 までの OU・ユーザー・GG- のグループはテンプレートで済んでいる）
   - OU：`New-ADOrganizationalUnit -Name Servers -Path "＜親の DN＞"`
   - グループ：`New-ADGroup -Name ＜DL-…＞ -GroupScope DomainLocal -Path "＜OU＞"` → `Add-ADGroupMember -Identity ＜DL-…＞ -Members ＜GG-…＞`
   - GUI では：Active Directory ユーザーとコンピューター
   - ポイント：AGDLP：ユーザー（Account）をグローバルグループ（部署）に、グローバルグループをドメインローカルグループ（資源への権限）に入れ、アクセス許可はドメインローカルグループに付ける。異動はグループの入れ替えだけで済む
2. **名前・アドレス・タイムゾーン**（可変\_基本・可変\_ネットワーク・共通設定のタイムゾーン）
   - 対象：FS01
   - コンピューター名：`Rename-Computer -NewName ＜コンピューター名＞`（再起動で反映）
   - IP アドレス：`New-NetIPAddress -InterfaceAlias Ethernet -IPAddress ＜IP＞ -PrefixLength ＜プレフィックス長＞ -DefaultGateway ＜GW＞`
   - DNS サーバー：`Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses ＜1 番目＞,＜2 番目＞`
   - タイムゾーン：`Set-TimeZone -Id "＜値＞"`（共通設定）
   - 時刻：`w32tm /config /syncfromflags:domhier /update`（共通設定。ドメインに参加したあと）
   - 反映：`Restart-Computer`
   - GUI では：サーバーマネージャー → ローカル サーバー（コンピューター名・Ethernet・タイム ゾーン）
3. **FS01：ドメインに参加**（「可変\_ドメイン参加」の FS01 の列）
   - 入れ方：`Add-Computer -DomainName ＜ドメイン＞ -OUPath "＜OU＞" -Credential ＜資格情報＞ -Restart`
   - GUI では：サーバーマネージャー → ローカル サーバー → ワークグループ → 変更
4. **役割と機能を入れる**（「可変\_役割・機能」）
   - 対象：FS01
   - 入れ方：`Install-WindowsFeature -Name ＜役割＞,＜役割＞ -IncludeManagementTools`（改行で並んだものをカンマでつなぐ）
   - 確認：`Get-WindowsFeature ＜役割＞` が \[X\]
   - GUI では：サーバーマネージャー → 管理 → 役割と機能の追加
5. **FS01：ディスク**（「可変\_ディスク」）
   - 入れ方：`Get-Disk` でディスク番号を確かめる → `Initialize-Disk -Number ＜番号＞ -PartitionStyle ＜形式＞` → `New-Partition -DiskNumber ＜番号＞ -UseMaximumSize -DriveLetter ＜ドライブ＞` → `Format-Volume -DriveLetter ＜ドライブ＞ -FileSystem NTFS -NewFileSystemLabel ＜ラベル＞ -Confirm:$false`
   - 確認：`Get-Volume`
   - GUI では：ディスクの管理（ディスクの初期化 → 新しいシンプル ボリューム）
   - ポイント：共有するデータは OS のドライブ（C:）とは別のボリュームに置く
6. **FS01：フォルダーと NTFS のアクセス許可**（「可変\_フォルダーとNTFS」）
   - 入れ方：1 行＝1 フォルダー。`New-Item -ItemType Directory -Path ＜フォルダー＞` → アクセス許可は 1 回で `icacls ＜フォルダー＞ /inheritance:r /grant "＜アカウント 1＞:＜権限＞" "＜アカウント 2＞:＜権限＞" …`（値の行をすべて並べる。(OI)(CI) も値のとおり）。継承が既定の行はフォルダーを作るだけ
   - 確認：`icacls ＜フォルダー＞` がシートと同じ
   - GUI では：エクスプローラー → フォルダーのプロパティ → セキュリティ → 詳細設定（継承の無効化）
   - ポイント：/inheritance:r は親からの許可を消すので、Administrators と SYSTEM の Full を先に（同じコマンドで）付ける。そうしないと管理者も入れなくなる
7. **FS01：共有**（「可変\_共有」）
   - 入れ方：1 行＝1 つ。`New-SmbShare -Name ＜共有名＞ -Path ＜パス＞ -FullAccess "＜Full の相手＞" -ChangeAccess "＜Change の相手＞"`（共有のアクセス許可の列のとおり）
   - 確認：`Get-SmbShareAccess -Name ＜共有名＞`
   - GUI では：フォルダーのプロパティ → 共有 → 詳細な共有 → アクセス許可
   - ポイント：共有のアクセス許可は広め（Authenticated Users に変更）にして、細かい制御は NTFS で行う。効くのは両方のうち厳しいほう
8. **DC01：グループポリシー（GPO）**（「可変\_GPO」）
   - 入れ方：GPO ごとに `New-GPO -Name ＜GPO＞ | New-GPLink -Target "＜リンク先＞"` → 行ごとに `Set-GPRegistryValue -Name ＜GPO＞ -Key "＜キー＞" -ValueName ＜値の名前＞ -Type ＜型＞ -Value ＜値＞`
   - 確認：`Get-GPInheritance -Target "＜リンク先＞"` に GPO がリンクされている
   - GUI では：グループ ポリシーの管理 → OU を右クリック →「このドメインに GPO を作成し、このコンテナーにリンクする」→ 編集（グループ ポリシー管理エディター）
   - ポイント：Default Domain Policy は直さず、目的ごとに GPO を作って OU にリンクする。「コンピューター」の設定はコンピューターのいる OU、「ユーザー」の設定はユーザーのいる OU にリンクしないと効かない
9. **PC：ポリシーと共有を確かめる**（「お題104\_…\_Windows11」・お題集の確認項目）
   - 入れ方：PC01 で `gpupdate /force` → `gpresult /r` に GPO が出る。`logon ＜ユーザー＞` → `net use ＜ドライブ＞: ＜共有の UNC パス＞` → ファイルを作れる／作れない共有を確かめる
   - ポイント：グループを変えたら、利用者はサインインし直す（`klist purge` でもよい）まで新しいグループが効かない

### 確認

- tanaka は Sales に書けて IT は開けない、sato はその逆
- PC01 の `gpresult /r` に PC-Security と Staff-Desktop
- お題集のお題 104 の確認項目
