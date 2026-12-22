// Windows Server 編 ④ 構築の進め方と手順
const { winMap } = require("./win-common");
const { arrow, label } = require("./win-draw");

module.exports = async (D) => {
  let s;
  const C = (t, o) => D.code(s, t, { x: 0.6, y: o.y || 1.85, w: 12.13, h: o.h, size: o.size || 13, title: o.title });
  D.titleSlide({
    series: "Windows Server 編 ④",
    title: "構築の進め方と手順",
    subtitle: "設計書の項目から、DC の構築・OU とユーザー・ドメイン参加・ファイル サーバー・グループ ポリシー・LAPS・テスト・毎日の点検・よくある障害まで、PowerShell のコマンドつきで進める",
  });

  s = D.slide("このシリーズの全体像", "④では、③の構成を実際に作る。サンドボックスのミッションと同じ順番で進める");
  await winMap(D, s, "w4");

  s = D.slide("この資料で学ぶこと", "手順は「設定する → 確かめる」を 1 組にする。確かめ方まで覚えると、障害のときも同じコマンドで調べられる");
  await D.steps(s, [
    { n: "01", t: "進め方", d: "全体の流れ、設計書とパラメータ シート、事前の準備" },
    { n: "02", t: "DC の構築", d: "初期設定、AD DS、フォレスト、確認、2 台目の DC、時刻・DNS・DHCP" },
    { n: "03", t: "OU・ユーザー・グループ", d: "OU、ユーザー（1 人ずつと CSV で一括）、AGDLP、新しい PC の置き場所" },
    { n: "04", t: "参加と共有", d: "PC とサーバーのドメイン参加、ファイル サーバー" },
    { n: "05", t: "グループ ポリシー", d: "GPO の作成とリンク、確認、LAPS" },
    { n: "06", t: "テストと運用・障害", d: "テスト項目、毎日の点検、よくある障害と直し方" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.72, gap: 0.1, titleW: 3.2 });

  // ========== 01 ==========
  D.section("01", "進め方", "いきなり作り始めない。決めて、書いて、確かめながら作る");

  s = D.slide("構築の全体の流れ", "大きく 6 つの段階。サンドボックスのミッションの A〜I も、この順番に並んでいる");
  await D.flow(s, [
    { t: "設計", d: "ドメイン名・IP・OU・GPO・命名規則をパラメータ シートに書く", color: "accent3" },
    { t: "DC", d: "2 台の DC と DNS・時刻・DHCP（A・B・C）", color: "accent1" },
    { t: "OU とアカウント", d: "OU・ユーザー・グループ（D）", color: "accent1" },
    { t: "参加と共有", d: "サーバーと PC の参加、ファイル サーバー（E・F）", color: "accent2" },
    { t: "GPO", d: "設定の配布と LAPS（G）", color: "accent2" },
    { t: "テストと運用", d: "テスト・点検・障害対応の練習（H・I）", color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.0, titleSize: 15, size: 13, gap: 0.24 });
  await D.callout(s, "各段階の終わりに「確かめるコマンド」を実行し、結果を手順書に貼っておく。あとで「どこまで正しく作れていたか」がわかる", { x: 0.6, y: 5.1, w: 12.13, h: 0.85, kind: "point" });

  s = D.slide("設計書・パラメータ シートの項目", "構築の手順書は、この表の値を埋め込んで作る。値が決まっていない項目があれば、作り始めない");
  D.table(s, [
    ["項目", "値（この資料の例）"],
    ["ドメイン名・NetBIOS 名・機能レベル", "corp.example.com・CORP・Windows Server 2025（Win2025）"],
    ["DC の名前・IP・DNS", "DC01 10.30.10.11（DNS: .12, 127.0.0.1）・DC02 10.30.10.12（DNS: .11, 127.0.0.1）"],
    ["ゲートウェイ・NTP・上位の DNS", "10.30.10.1・10.30.10.123・198.51.100.53"],
    ["DHCP スコープ", "10.30.20.101〜199 /24、ルーター 10.30.20.1、DNS 10.30.10.11・.12"],
    ["OU", "Corp > Users（Sales・Accounting）・Computers（PCs・Servers）・Groups・Admins"],
    ["パスワードとロックアウト", "12 文字以上・複雑さあり・5 回で 30 分ロック"],
    ["DSRM・管理者のパスワード", "パスワード管理のしくみで保管（手順書には書かない）"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [4.0, 8.13], rowH: 0.62, size: 14, boldFirst: true });

  s = D.slide("事前の準備（チェックリスト）", "当日に「足りない」とならないように、前もってそろえておく");
  await D.cards(s, [
    { icon: "FaCompactDisc", title: "OS とライセンス", body: "Windows Server 2025 のメディアとライセンス、Windows 11 Pro 以上（Home は参加できない）", color: "accent1" },
    { icon: "FaNetworkWired", title: "ネットワーク", body: "VLAN・ゲートウェイ・ip helper-address・ファイアウォールで AD のポートを通す", color: "accent2" },
    { icon: "FaClock", title: "時刻と名前", body: "社内の NTP サーバー、社外の名前を引く上位の DNS、ドメイン名が持っているドメインか", color: "accent5" },
    { icon: "FaKey", title: "パスワードの保管", body: "ローカル管理者・DSRM・Domain Admins のパスワードを安全に保管する場所", color: "accent4" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.6, cols: 2, size: 14, titleSize: 17 });

  // ========== 02 ==========
  D.section("02", "DC の構築", "名前と IP → AD DS の役割 → フォレスト → 確認 → 2 台目 → 時刻・DNS・DHCP");

  s = D.slide("① サーバーの初期設定", "インストール直後の仮の名前と自動の IP（169.254.x.x）を、設計どおりに変える（ミッション A-1・A-2）");
  C(`Rename-Computer -NewName DC01
New-NetIPAddress -InterfaceAlias Ethernet -IPAddress 10.30.10.11 -PrefixLength 24 -DefaultGateway 10.30.10.1
Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 10.30.10.11,127.0.0.1
Restart-Computer`, { h: 1.9, title: "DC01（PowerShell を管理者として実行）" });
  D.table(s, [
    ["確かめること", "コマンド"],
    ["名前が変わった", "hostname"],
    ["IP・ゲートウェイ・DNS", "ipconfig /all"],
    ["NIC の名前", "Get-NetAdapter（日本語版では「イーサネット」のこともある）"],
  ], { x: 0.6, y: 4.0, w: 12.13, colW: [3.6, 8.53], rowH: 0.52, size: 14 });
  D.text(s, "Windows Update も、この段階で済ませておく。名前の変更を反映する前に、次の手順に進まない", { x: 0.6, y: 6.2, w: 12.13, h: 0.45, size: 14, color: "accent3", margin: 0 });

  s = D.slide("② AD DS の役割を入れる", "役割と管理ツールを一緒に入れる。入れただけでは、まだ DC ではない（ミッション B-1）");
  C(`PS C:\\> Install-WindowsFeature AD-Domain-Services -IncludeManagementTools

Success Restart Needed Exit Code      Feature Result
------- -------------- ---------      --------------
True    No             Success        {Active Directory ドメイン サービス, グループ ポリシーの管理, ...}`, { h: 2.0 });
  await D.callout(s, "-IncludeManagementTools を付けないと、Get-ADUser や New-GPO などの管理ツールが入らない（「用語 'Get-ADUser' は…認識されません」になる）", { x: 0.6, y: 4.1, w: 12.13, h: 0.85, kind: "warn" });
  D.text(s, "確認：Get-WindowsFeature AD-Domain-Services（[X] が付いていれば入っている）", { x: 0.6, y: 5.2, w: 12.13, h: 0.45, size: 14, color: "accent3", margin: 0 });

  s = D.slide("③ 新しいフォレストを作る", "1 台目の DC を作ると、フォレストとドメインが同時にできる。終わると自動で再起動する（ミッション B-2）");
  C(`Install-ADDSForest -DomainName corp.example.com -DomainNetbiosName CORP \`
  -ForestMode Win2025 -DomainMode Win2025 -InstallDns
SafeModeAdministratorPassword: ********          # DSRM のパスワード（2 回）
続行しますか? [Y] はい(Y) ...                   # Y`, { h: 1.8 });
  await D.cards(s, [
    { title: "DSRM のパスワード", body: "AD が壊れたときに使う「ディレクトリ サービス復元モード」の管理者のパスワード。必ず保管する", color: "accent4" },
    { title: "管理者のパスワード", body: "ローカルの Administrator が、そのままドメインの Administrator になる（パスワードも同じ）", color: "accent1" },
    { title: "DNS の委任の警告", body: "社内だけで使うドメインなら、親ゾーンがないという警告は気にしなくてよい", color: "accent3" },
  ], { x: 0.6, y: 3.9, w: 12.13, h: 2.6, cols: 3, size: 14, titleSize: 16 });

  s = D.slide("④ できたドメインを確かめる", "作ったら、すぐに確かめる。この 4 つは、毎日の点検や障害のときにも使う（ミッション B-3）");
  D.table(s, [
    ["コマンド", "確かめること", "正常なとき"],
    ["Get-ADDomain", "ドメイン名・機能レベル・FSMO", "DNSRoot が corp.example.com、DomainMode が Windows2025Domain"],
    ["Resolve-DnsName -Type SRV _ldap._tcp.dc._msdcs.corp.example.com", "DC を探す SRV レコード", "dc01.corp.example.com が返る"],
    ["dcdiag /q", "DC の健康診断（エラーだけ表示）", "何も表示されない"],
    ["netdom query fsmo", "5 つの FSMO の持ち主", "すべて DC01"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [5.4, 3.3, 3.43], rowH: 0.8, size: 14 });
  await D.callout(s, "dcdiag の結果にエラーがあれば、次の手順に進まない。多くは DNS（DC 自身の DNS の設定）が原因", { x: 0.6, y: 6.0, w: 12.13, h: 0.75, kind: "tip" });

  s = D.slide("⑤ 2 台目の DC（DC02）を追加する", "DC02 の DNS を DC01 に向けてから昇格する。終わったら DNS を相互参照にする（ミッション B-4）");
  C(`# DC02 で実行
Install-WindowsFeature AD-Domain-Services -IncludeManagementTools
Install-ADDSDomainController -DomainName corp.example.com -InstallDns -Credential (Get-Credential CORP\\Administrator)
Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 10.30.10.11,127.0.0.1
# DC01 で実行
Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 10.30.10.12,127.0.0.1
repadmin /replsummary`, { h: 2.55 });
  D.table(s, [
    ["失敗したとき", "見るところ"],
    ["「ドメインの DC に接続できませんでした」", "DC02 の DNS が DC01 を向いているか（ipconfig /all）"],
    ["「ユーザー名またはパスワードが正しくありません」", "CORP\\Administrator のパスワード（DC01 のローカル管理者と同じ）"],
  ], { x: 0.6, y: 4.65, w: 12.13, colW: [5.6, 6.53], rowH: 0.6, size: 14 });

  s = D.slide("⑥ 時刻・DNS・DHCP を整える", "PDC の時刻の元、逆引きとフォワーダー、社員の PC 向けの DHCP（ミッション B-5・C-1・C-2）");
  C(`w32tm /config /manualpeerlist:"10.30.10.123,0x8" /syncfromflags:manual /reliable:yes /update
w32tm /resync ; w32tm /query /source
Add-DnsServerPrimaryZone -NetworkId "10.30.10.0/24" -ReplicationScope Domain
Add-DnsServerPrimaryZone -NetworkId "10.30.20.0/24" -ReplicationScope Domain
Add-DnsServerForwarder -IPAddress 198.51.100.53
Install-WindowsFeature DHCP -IncludeManagementTools ; Add-DhcpServerInDC
Add-DhcpServerv4Scope -Name "Tokyo-PC" -StartRange 10.30.20.101 -EndRange 10.30.20.199 -SubnetMask 255.255.255.0
Set-DhcpServerv4OptionValue -ScopeId 10.30.20.0 -Router 10.30.20.1 -DnsServer 10.30.10.11,10.30.10.12 -DnsDomain corp.example.com`, { h: 3.2, title: "DC01 で実行" });
  await D.callout(s, "Set-DhcpServerv4OptionValue は、指定した DNS サーバーが本当に答えるかを確かめる。DC02 の DNS が動いてから実行する", { x: 0.6, y: 5.3, w: 12.13, h: 0.8, kind: "info" });
  D.text(s, "PC 側の確認：ipconfig /renew → ipconfig /all（IP・DNS・DHCP サーバーが入っているか）", { x: 0.6, y: 6.25, w: 12.13, h: 0.45, size: 14, color: "accent3", margin: 0 });

  // ========== 03 ==========
  D.section("03", "OU・ユーザー・グループ", "親の OU から順に作り、ユーザーを作り、AGDLP のグループでつなぐ");

  s = D.slide("OU を作る", "親から順に作る。親がないと「ディレクトリ オブジェクトが見つかりません」になる（ミッション D-1）");
  C(`New-ADOrganizationalUnit -Name Corp -Path "DC=corp,DC=example,DC=com"
New-ADOrganizationalUnit -Name Users -Path "OU=Corp,DC=corp,DC=example,DC=com"
New-ADOrganizationalUnit -Name Computers -Path "OU=Corp,DC=corp,DC=example,DC=com"
New-ADOrganizationalUnit -Name Sales -Path "OU=Users,OU=Corp,DC=corp,DC=example,DC=com"
New-ADOrganizationalUnit -Name PCs -Path "OU=Computers,OU=Corp,DC=corp,DC=example,DC=com"
# ...（Groups・Admins・Accounting・Servers も同じように）
Get-ADOrganizationalUnit -Filter * | Format-Table Name,DistinguishedName`, { h: 2.85 });
  await D.callout(s, "OU は既定で「誤って削除されないよう保護」が付く。消すときは Set-ADOrganizationalUnit -ProtectedFromAccidentalDeletion $false を先に実行する", { x: 0.6, y: 4.95, w: 12.13, h: 0.85, kind: "info" });

  s = D.slide("ユーザーを作る（1 人ずつ・CSV で一括）", "-Enabled $true を付けないと無効で作られる。パスワードがルールに合わないと、無効のまま作られてエラーになる（ミッション D-2）");
  C(`New-ADUser -Name "山田 太郎" -GivenName 太郎 -Surname 山田 -SamAccountName t.yamada \`
  -UserPrincipalName t.yamada@corp.example.com -Path "OU=Sales,OU=Users,OU=Corp,DC=corp,DC=example,DC=com" \`
  -AccountPassword (ConvertTo-SecureString "Init-Pass#2026" -AsPlainText -Force) -ChangePasswordAtLogon $true -Enabled $true`, { h: 1.55, title: "1 人ずつ" });
  C(`Import-Csv C:\\Setup\\users.csv | ForEach-Object {
  New-ADUser -Name $_.Name -SamAccountName $_.SamAccountName -UserPrincipalName $_.UserPrincipalName -Path $_.Path \`
    -AccountPassword (ConvertTo-SecureString "Init-Pass#2026" -AsPlainText -Force) -ChangePasswordAtLogon $true -Enabled $true }`, { y: 3.5, h: 1.75, title: "CSV（Name・SamAccountName・UserPrincipalName・Path などの列）から一括" });
  D.text(s, ["初期パスワードは仮の値にし、「次回ログオン時に変更が必要」にする（資料の値は演習用の架空のもの）", "管理者には別のアカウント（adm.tanaka）を作り、Add-ADGroupMember \"Domain Admins\" で権限を付ける"], { x: 0.6, y: 5.4, w: 12.13, h: 1.1, size: 14 });

  s = D.slide("グループを作って AGDLP でつなぐ", "グローバル グループに人を、ドメイン ローカル グループにグローバル グループを入れる（ミッション D-3）");
  C(`New-ADGroup -Name GG_Sales -GroupScope Global -GroupCategory Security -Path "OU=Groups,OU=Corp,DC=corp,DC=example,DC=com"
New-ADGroup -Name DL_FS01_Sales_RW -GroupScope DomainLocal -GroupCategory Security -Path "OU=Groups,OU=Corp,DC=corp,DC=example,DC=com"
Add-ADGroupMember -Identity GG_Sales -Members t.yamada,h.sato
Add-ADGroupMember -Identity DL_FS01_Sales_RW -Members GG_Sales
Get-ADGroupMember DL_FS01_Sales_RW -Recursive | Format-Table Name,SamAccountName`, { h: 2.2 });
  await D.callout(s, "向きを逆にする（グローバル グループにドメイン ローカル グループを入れる）とエラーになる。AGDLP の順番を守る", { x: 0.6, y: 4.3, w: 12.13, h: 0.8, kind: "warn" });

  s = D.slide("新しい PC の置き場所を変える（redircmp）", "参加した PC が最初から PCs OU に入り、会社の GPO を受け取るようにする（ミッション D-4）");
  C(`PS C:\\> redircmp "OU=PCs,OU=Computers,OU=Corp,DC=corp,DC=example,DC=com"
リダイレクトは成功しました。
PS C:\\> (Get-ADDomain).ComputersContainer
OU=PCs,OU=Computers,OU=Corp,DC=corp,DC=example,DC=com`, { h: 1.9 });
  D.text(s, ["サーバーは Add-Computer の -OUPath で、参加のときに置き場所（Servers OU）を指定する", "ユーザーの既定の置き場所は redirusr で変えられる"], { x: 0.6, y: 4.0, w: 12.13, h: 1.0, size: 14 });

  // ========== 04 ==========
  D.section("04", "参加と共有", "サーバーと PC をドメインに入れ、部署ごとの共有フォルダーを作る");

  s = D.slide("サーバーと PC をドメインに参加させる", "PC の DNS が DC を向いていれば、Add-Computer 1 行で参加と名前の変更ができる（ミッション E-1・E-2）");
  C(`# FS01（Servers OU を指定）
Add-Computer -DomainName corp.example.com -OUPath "OU=Servers,OU=Computers,OU=Corp,DC=corp,DC=example,DC=com" -Credential CORP\\Administrator -Restart
# PC01（名前の変更も一緒に。置き場所は redircmp で PCs OU）
Add-Computer -DomainName corp.example.com -NewName PC01 -Credential CORP\\Administrator -Restart`, { h: 1.9 });
  D.table(s, [
    ["エラー", "原因と対処"],
    ["指定されたドメインが存在しないか、またはアクセスできません", "PC の DNS が DC を向いていない（DHCP のオプション 006・ipconfig /all）"],
    ["ユーザー名またはパスワードが正しくありません", "資格情報のまちがい。CORP\\ を付けて入力する"],
    ["参加後に GPO が当たらない", "Computers コンテナーに入った（redircmp を忘れた）→ Move-ADObject で PCs へ"],
  ], { x: 0.6, y: 4.0, w: 12.13, colW: [5.2, 6.93], rowH: 0.6, size: 14 });
  D.text(s, "参加して再起動したら、社員のアカウント（CORP\\t.yamada）でサインインし、初回のパスワード変更を確かめる", { x: 0.6, y: 6.5, w: 12.13, h: 0.45, size: 14, color: "accent3", margin: 0 });

  s = D.slide("ファイル サーバーを作る", "フォルダー → NTFS（継承を切って DL に許可）→ 共有、の順に作り、PC から確かめる（ミッション F-1）");
  C(`Install-WindowsFeature FS-FileServer
New-Item -Path D:\\Share\\Sales -ItemType Directory
icacls D:\\Share\\Sales /inheritance:r /grant "CORP\\Domain Admins:(OI)(CI)F" "SYSTEM:(OI)(CI)F" "CORP\\DL_FS01_Sales_RW:(OI)(CI)M"
New-SmbShare -Name Sales -Path D:\\Share\\Sales -FullAccess "CORP\\Domain Admins" -ChangeAccess "CORP\\Domain Users"
icacls D:\\Share\\Sales          # 確認：(I) の付いた継承の行と BUILTIN\\Users が消えている`, { h: 2.3, title: "FS01 で実行" });
  D.table(s, [
    ["テスト", "期待する結果"],
    ["PC01 の山田さん（営業）が \\\\FS01\\Sales にファイルを保存", "保存できる"],
    ["経理部の鈴木さんが \\\\FS01\\Sales を開く", "「アクセスが拒否されました」"],
  ], { x: 0.6, y: 4.4, w: 12.13, colW: [7.6, 4.53], rowH: 0.6, size: 14 });

  // ========== 05 ==========
  D.section("05", "グループ ポリシー", "GPO を作り、設定を入れ、リンクし、PC で確かめる。LAPS もここで入れる");

  s = D.slide("GPO を作ってリンクする", "レジストリで決まる設定は Set-GPRegistryValue で入れられる。ドライブ マップや LAPS の設定は画面で入れる（ミッション G-2〜G-5）");
  C(`New-GPO -Name "U_Standard_Desktop"
Set-GPRegistryValue -Name "U_Standard_Desktop" -Key "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\Explorer" \`
  -ValueName NoControlPanel -Type DWord -Value 1
Set-GPRegistryValue -Name "U_Standard_Desktop" -Key "HKCU\\Software\\Policies\\Microsoft\\Windows\\Control Panel\\Desktop" \`
  -ValueName ScreenSaveTimeOut -Type String -Value 600
New-GPLink -Name "U_Standard_Desktop" -Target "OU=Users,OU=Corp,DC=corp,DC=example,DC=com"
Get-GPInheritance -Target "OU=Sales,OU=Users,OU=Corp,DC=corp,DC=example,DC=com"`, { h: 2.85 });
  await D.callout(s, "パスワードとロックアウトは、グループ ポリシーの管理で **Default Domain Policy** を編集する（ミッション G-1）。確認は Get-ADDefaultDomainPasswordPolicy", { x: 0.6, y: 4.95, w: 12.13, h: 0.85, kind: "point" });

  s = D.slide("PC で確かめる（gpupdate と gpresult）", "GPO を作ったら、PC で読み直して、届いた GPO と届かなかった GPO の理由を見る");
  C(`PS C:\\Users\\t.yamada> gpupdate /force
コンピューター ポリシーの更新が正常に完了しました。
ユーザー ポリシーの更新が正常に完了しました。
PS C:\\Users\\t.yamada> gpresult /r /scope user
    適用されたグループ ポリシー オブジェクト
        U_Standard_Desktop
    以下の GPO はフィルターで除外されたため適用されませんでした
        U_Sales_ScreenLock
            フィルター:  拒否 (不明な理由)`, { h: 3.0 });
  D.table(s, [
    ["フィルターの表示", "意味"],
    ["未適用 (空)", "その面（ユーザー / コンピューター）に設定がない"],
    ["拒否 (セキュリティ)", "セキュリティ フィルターの対象外（適用の許可がない）"],
    ["拒否 (不明な理由)", "コンピューターが GPO を読めない（MS16-072）"],
  ], { x: 0.6, y: 5.0, w: 12.13, colW: [3.6, 8.53], rowH: 0.46, size: 14 });

  s = D.slide("Windows LAPS を入れる", "スキーマの拡張と権限は PowerShell、ポリシーの中身はグループ ポリシーの管理の画面で設定する（ミッション G-5）");
  C(`Update-LapsADSchema
Set-LapsADComputerSelfPermission -Identity "OU=PCs,OU=Computers,OU=Corp,DC=corp,DC=example,DC=com"
New-GPO -Name "C_PC_LAPS" | New-GPLink -Target "OU=PCs,OU=Computers,OU=Corp,DC=corp,DC=example,DC=com"
# 画面で：コンピューターの構成 > 管理用テンプレート > システム > LAPS
#   バックアップ先 = Active Directory、管理するアカウント = localadmin、15 文字・30 日
Get-LapsADPassword -Identity PC01 -AsPlainText      # PC で gpupdate /force のあと`, { h: 2.55 });
  await D.callout(s, "PC のイベント ログ（Application、ソース Microsoft-Windows-LAPS）に、パスワードを AD に保存した記録が残る。失敗したら、スキーマと権限の手順を見直す", { x: 0.6, y: 4.65, w: 12.13, h: 0.85, kind: "info" });

  // ========== 06 ==========
  D.section("06", "テストと運用・障害", "テストで確かめてから引き渡し、毎日の点検で異常を早く見つけ、よくある障害は手順にしておく");

  s = D.slide("テスト項目の例", "「設定したこと」ではなく「利用者から見てどうなるか」で確かめる");
  D.table(s, [
    ["分類", "テスト", "期待する結果"],
    ["冗長化", "DC01 を止めて PC にサインイン", "DC02 でサインインできる"],
    ["DHCP・DNS", "新しい PC をつなぐ", "10.30.20.101〜 の IP、DNS は DC 2 台"],
    ["参加", "PC をドメインに参加", "PCs OU に入り、GPO が届く"],
    ["共有", "部署ごとにファイルを保存・ほかの部署を開く", "自部署は保存でき、他部署は拒否される"],
    ["GPO", "画面ロック・ドライブ・USB を確かめる", "10 分でロック、S: か T: が見える、USB は拒否"],
    ["ロックアウト", "パスワードを 5 回まちがえる", "ロックされ、30 分後か管理者の解除で戻る"],
    ["LAPS", "Get-LapsADPassword で取り出す", "取り出したパスワードで .\\localadmin に入れる"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.0, 5.2, 4.93], rowH: 0.6, size: 14, boldFirst: true });

  s = D.slide("毎日の点検とバックアップ", "毎朝の点検は 5 分で終わるようにコマンドを決めておく。バックアップは GPO とシステム状態（ミッション H-1・H-2）");
  C(`dcdiag /q                                   # 何も出なければ正常
dcdiag /q /s:DC02
repadmin /replsummary                       # 失敗が 0
Get-Service NTDS,DNS,Netlogon,Kdc,ADWS,W32Time
Backup-GPO -All -Path C:\\Backup\\GPO
wbadmin start systemstatebackup -backupTarget:E: -quiet`, { h: 2.6 });
  await D.callout(s, "DC01 を長く止める保守の前には、Move-ADDirectoryServerOperationMasterRole で FSMO を DC02 に移し、時刻の設定も移す（ミッション H-4）", { x: 0.6, y: 4.7, w: 12.13, h: 0.85, kind: "tip" });

  s = D.slide("よくある障害と直し方", "症状から原因を絞り、確かめるコマンドで裏を取ってから直す（ミッション I-1〜I-5、G-6・G-7）");
  D.table(s, [
    ["症状", "よくある原因", "確かめる・直す"],
    ["サインインできない（ロック）", "パスワードのまちがい・古いパスワードを覚えた機器", "Search-ADAccount -LockedOut、PDC の 4740 → Unlock-ADAccount"],
    ["共有も GPO も届かない", "PC の DNS が社外を向いている", "ipconfig /all・nltest /dsgetdc → DNS を DHCP に戻す"],
    ["信頼関係に失敗しました", "PC を古いスナップショットに戻した", ".\\localadmin（LAPS）で入り Test-ComputerSecureChannel -Repair"],
    ["DC によって見える内容が違う", "レプリケーションの失敗（1722）", "repadmin /replsummary・Test-NetConnection -Port 135 → ファイアウォール"],
    ["消してしまった", "まちがえて削除", "Get-ADObject -IncludeDeletedObjects | Restore-ADObject"],
    ["GPO が効かない", "リンク先・フィルター・読み取りの許可", "gpresult /r・Get-GPInheritance → リンク・委任を直す"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.9, 3.7, 5.53], rowH: 0.7, size: 13, boldFirst: true });

  s = D.slide("GPO が効かないときの調べ方", "上から順に確かめると、ほとんどの原因にたどり着ける");
  await D.steps(s, [
    { n: "1", t: "届く範囲か", d: "ユーザーの設定はユーザーの OU、コンピューターの設定はコンピューターの OU にリンクしているか（Get-GPInheritance）" },
    { n: "2", t: "読み直したか", d: "gpupdate /force、サインインし直し、再起動。グループを変えたら klist purge かサインインし直し" },
    { n: "3", t: "フィルター", d: "gpresult /r の「フィルター」欄。拒否 (セキュリティ) か 拒否 (不明な理由) か" },
    { n: "4", t: "GPO の状態", d: "「ユーザーの構成の設定を無効にする」などになっていないか、リンクが有効か" },
    { n: "5", t: "DC に届くか", d: "DNS・ネットワーク・信頼関係。gpupdate のエラーとイベント ログ（GroupPolicy）を見る" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.82, gap: 0.12, titleW: 2.2 });

  s = D.slide("サンドボックスで練習する", "ブラウザーだけで、この資料の手順を最初から最後まで試せる。わからなくなったらヒントと解答例を見る");
  D.table(s, [
    ["グループ", "ミッション", "この資料の章"],
    ["準備・AD を作る", "A-1〜B-5：名前と IP、AD DS、フォレスト、確認、DC02、時刻", "02 DC の構築"],
    ["DNS と DHCP", "C-1・C-2：逆引き・フォワーダー・DHCP", "02 DC の構築"],
    ["OU・ユーザー・グループ", "D-1〜D-4：OU・ユーザー・AGDLP・redircmp", "03 OU・ユーザー・グループ"],
    ["参加・ファイル サーバー", "E-1〜F-2：参加・共有・部署の異動", "04 参加と共有"],
    ["グループ ポリシー", "G-1〜G-8：パスワード・GPO・ドライブ・USB・LAPS・効かない GPO・継承", "05 グループ ポリシー"],
    ["運用・障害対応", "H-1〜I-5：点検・バックアップ・FSMO・ロック・DNS・信頼関係・レプリケーション・ごみ箱", "06 テストと運用・障害"],
    ["AD 以外の役割", "J-1〜M-2：DFS・FSRM・シャドウ コピー・印刷・WSUS・証明書・IIS・Hyper-V・DHCP の冗長化・RDP・NPS・UPN", "⑤ の資料"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.8, 6.4, 2.93], rowH: 0.56, size: 13, boldFirst: true });
  D.text(s, "サンドボックスの PowerShell は練習用の再現で、本物の出力とは細部が違うことがある。本番の前には評価版の仮想マシンでも確かめる", { x: 0.6, y: 6.5, w: 12.13, h: 0.45, size: 13, color: "accent3", margin: 0 });

  s = D.slide("まとめ", "設計を書き、PowerShell で作り、確かめるコマンドを毎回実行する");
  await D.cards(s, [
    { icon: "FaClipboardList", title: "決めてから作る", body: "パラメータ シートの値がそろってから。値は手順書のコマンドにそのまま入れる", color: "accent1" },
    { icon: "FaServer", title: "DC の構築", body: "名前と IP → AD DS → フォレスト → 確認 → DC02 → 時刻・DNS・DHCP", color: "accent2" },
    { icon: "FaSitemap", title: "OU から GPO まで", body: "OU → ユーザー → AGDLP → 参加 → 共有 → GPO → LAPS", color: "accent5" },
    { icon: "FaStethoscope", title: "確かめる・直す", body: "dcdiag・repadmin・gpresult・nltest。症状から原因を絞って直す", color: "accent3" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.0, cols: 2, size: 14, titleSize: 17, layout: "row" });
  D.text(s, "AD 以外の役割（DFS・WSUS・証明書・Hyper-V・NPS など）は ⑤ へ。構築サンドボックスの 48 のミッションで、手を動かして確かめよう", { x: 0.6, y: 6.1, w: 12.13, h: 0.5, size: 15, color: "accent1", bold: true, margin: 0 });
};
