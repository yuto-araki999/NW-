<!--SEC 125-->
## お題 125 IIS と AD CS（社内 CA の証明書で HTTPS）

社内ポータル www.minato.local を IIS で作り、社内の CA が出した証明書で HTTPS にします。CA01 にエンタープライズのルート CA を立てると、ドメインのコンピューターは GPO で自動的にその CA を信頼します。社員は Windows 認証（パスワードを入れずにサインインした社員として）で入ります。ドメインに入っていない Linux からも、CA 証明書を入れれば証明書のエラーなしで見られます。

### 機器と配線

機器：GW-RT（ルーター。設定済み）、SW-SRV・SW-CL（L2 スイッチ。設定不要）、DC01（AD DS・DNS。minato.local。10.125.10.11）、CA01・WEB01（Windows Server 2022。ドメイン参加済み。10.125.10.12・.21）、LNX01（Rocky Linux 9。ドメイン外。10.125.10.31）、PC01（Windows 11。ドメイン参加済み。10.125.20.101）。WEB01 の C:\Sites\intranet にポータルのコンテンツ（MINATO Intranet）が置いてあります。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 ・ 0/1 | SW-SRV ・ SW-CL | GigabitEthernet0/1 |
| 2 | SW-SRV | FastEthernet0/1 〜 0/4 | DC01 ・ CA01 ・ WEB01 ・ LNX01 | Ethernet0 |
| 3 | SW-CL | FastEthernet0/1 | PC01 | Ethernet0 |

### 要件

1. CA01：エンタープライズのルート CA MINATO-CA（SHA256・2048 ビット・10 年）を立てる。Web 登録も入れ、http://ca01.minato.local/CertEnroll/ で CA 証明書を配る
2. DNS に www.minato.local（web01.minato.local の別名）を登録する
3. WEB01：IIS を入れ、サイト intranet（C:\Sites\intranet、ホスト名 www.minato.local、80 番）を作る
4. WEB01 が WebServer テンプレートで証明書（CN=www.minato.local、SAN に www と web01）を取れるようにし、取った証明書で https（443、SNI）を付ける
5. intranet は匿名をやめて Windows 認証にする
6. PC01：GPO で MINATO-CA を信頼し、社員 tanaka で https://www.minato.local/ が開ける
7. LNX01：MINATO-CA の証明書を信頼ストアに入れ、curl で証明書のエラーが出ない（中身は NTLM で tanaka として見る）

### パラメータシート

| 項目 | 値 |
| --- | --- |
| CA | ADCS-Cert-Authority・ADCS-Web-Enrollment、-CAType EnterpriseRootCA -CACommonName MINATO-CA -KeyLength 2048 -HashAlgorithmName SHA256 -ValidityPeriod Years -ValidityPeriodUnits 10 |
| 実行するアカウント | MINATO\Administrator（エンタープライズ CA は Enterprise Admins が要る） |
| DNS | www CNAME web01.minato.local |
| IIS | Web-Server・Web-Windows-Auth。サイト intranet：C:\Sites\intranet、http *:80:www.minato.local、https *:443:www.minato.local（SslFlags 1） |
| テンプレートの権限 | WebServer に MINATO\WEB01$ の Enroll（dsacls … /G "MINATO\WEB01$:CA;Enroll"） |
| 証明書 | Get-Certificate -Template WebServer -DnsName www.minato.local,web01.minato.local -SubjectName CN=www.minato.local -CertStoreLocation Cert:\LocalMachine\My |
| 認証 | anonymousAuthentication false、windowsAuthentication true（-Location intranet） |
| LNX01 | /etc/pki/ca-trust/source/anchors/minato-ca.crt → update-ca-trust |

### 進める順番

1. CA01：logon MINATO\Administrator → 機能 → Install-AdcsCertificationAuthority → Install-AdcsWebEnrollment → certutil -CAInfo
2. DC01：CNAME を登録 → Resolve-DnsName
3. WEB01：機能 → New-Website → LNX01 から curl http://www.minato.local/
4. DC01：dsacls で WebServer に WEB01$ の Enroll → WEB01：Get-Certificate → New-WebBinding（https）→ AddSslCertificate
5. WEB01：Set-WebConfigurationProperty で認証を切り替える
6. PC01：gpupdate /force → Cert:\LocalMachine\Root に MINATO-CA → logon MINATO\tanaka → Invoke-WebRequest -UseDefaultCredentials
7. LNX01：CA 証明書を取ってきて update-ca-trust → curl

### つまずきやすい点

- ローカルの Administrator ではエンタープライズ CA を立てられない（AD に書き込む権限が無い）
- WebServer テンプレートは、既定では Domain Admins・Enterprise Admins しか登録できない。コンピューターが自分で取るなら、そのコンピューターアカウント（WEB01$）に Enroll を与える
- https のバインドを作っただけで証明書を付けないと、TLS の接続が切れる（curl は rc=35）
- 同じ IP・ポート・ホスト名のバインドを持つサイトを 2 つ作ると、あとのサイトは起動しない（Stopped）
- ホスト名のないバインド（*:80:）の Default Web Site は、名前が合わないアクセスを全部拾う
- Windows 認証で、サインインしていない（ローカルの）ユーザーは 401。ドメインのユーザーでサインインしてから開く
- Linux は AD の GPO を受け取らないので、CA 証明書を自分で信頼ストアに入れる（curl は rc=60 が「信頼できない」）

### 確認項目

- [ ] CA01：certutil -CAInfo に Enterprise Root CA、Get-CATemplate に WebServer
- [ ] WEB01：Get-ChildItem Cert:\LocalMachine\My に CN=www.minato.local（発行者 MINATO-CA）。Get-WebBinding に https *:443:www.minato.local 1
- [ ] PC01：Cert:\LocalMachine\Root に CN=MINATO-CA。tanaka で https://www.minato.local/ が 200
- [ ] LNX01：trust list に MINATO-CA。curl https://www.minato.local/ が 401（認証が要る）で証明書のエラーなし。--ntlm -u で MINATO Intranet
- [ ] WEB01 の W3C ログ（C:\inetpub\logs\LogFiles\W3SVC2）に tanaka

<!--SEC 126-->
## お題 126 Windows フェイルオーバークラスタ（iSCSI の共有ディスク）

ファイルサーバーを 2 台の Windows Server でクラスターにして、片方が止まっても共有が使えるようにします。共有ディスクは、STOR01 の iSCSI ターゲットが出す仮想ディスクです。NODE01・NODE02 のどちらからも同じディスクが見え、使うのは役割を持っているノードだけです。クォーラムには小さなディスク（監視ディスク）を使います。

### 機器と配線

機器：GW-RT（ルーター。設定済み）、SW-SRV・SW-CL（L2 スイッチ。設定不要）、DC01（AD DS・DNS。10.126.10.11）、STOR01（Windows Server 2022。D: 200 GB。10.126.10.20）、NODE01・NODE02（Windows Server 2022。10.126.10.31・.32）、PC01（Windows 11。10.126.20.101）。STOR01・NODE01・NODE02・PC01 はドメイン参加済みです。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 ・ 0/1 | SW-SRV ・ SW-CL | GigabitEthernet0/1 |
| 2 | SW-SRV | FastEthernet0/1 〜 0/4 | DC01 ・ STOR01 ・ NODE01 ・ NODE02 | Ethernet0 |
| 3 | SW-CL | FastEthernet0/1 | PC01 | Ethernet0 |

### 要件

1. STOR01：iSCSI ターゲット CLUSTER に、仮想ディスク Witness（1 GB）と Data（100 GB、どちらも D:\iSCSI）を割り当てる。接続できるのは NODE01・NODE02 だけ
2. NODE01・NODE02：iSCSI イニシエーターで接続する（再起動してもつなぎ直す）。フェイルオーバークラスタリングの機能を入れる
3. NODE01：2 つのディスクを初期化して、Q:（Witness）と E:（Data）にフォーマットする
4. 検証してから、クラスター MINATO-CL（10.126.10.50）を作る。クォーラムはディスク監視（Witness）
5. ファイルサーバーの役割 FS-CL（10.126.10.51、Data のディスク）を作り、共有 Data（E:\Shares\Data。Domain Admins はフル、Domain Users は変更）を FS-CL の名前で出す
6. PC01（tanaka）から \\FS-CL\Data に書き込める。役割を NODE02 に移しても、NODE02 が落ちても使える

### パラメータシート

| 項目 | 値 |
| --- | --- |
| iSCSI ターゲット | FS-iSCSITarget-Server。New-IscsiVirtualDisk D:\iSCSI\Witness.vhdx 1GB・D:\iSCSI\Data.vhdx 100GB、ターゲット CLUSTER（InitiatorIds IQN:iqn.1991-05.com.microsoft:node01.minato.local・node02.minato.local） |
| イニシエーター | MSiSCSI を自動・起動、New-IscsiTargetPortal 10.126.10.20、Connect-IscsiTarget -IsPersistent $true |
| ディスク | Disk 1：GPT・Q:・NTFS・Witness。Disk 2：GPT・E:・NTFS・Data |
| クラスター | New-Cluster -Name MINATO-CL -Node NODE01,NODE02 -StaticAddress 10.126.10.50（MINATO\Administrator） |
| クォーラム | NodeAndDiskMajority（Cluster Disk 1） |
| 役割 | Add-ClusterFileServerRole -Name FS-CL -Storage "Cluster Disk 2" -StaticAddress 10.126.10.51 |
| 共有 | New-SmbShare -Name Data -Path E:\Shares\Data -ScopeName FS-CL、NTFS は Domain Users:(OI)(CI)M |

### 進める順番

1. STOR01：機能 → フォルダー → 仮想ディスク 2 つ → ターゲット（InitiatorIds）→ 割り当て
2. NODE01・NODE02：MSiSCSI → ポータル → Connect-IscsiTarget → 機能
3. NODE01：Set-Disk -IsOffline $false → Initialize-Disk → New-Partition → Format-Volume（2 つ）
4. NODE01：logon MINATO\Administrator → Test-Cluster → New-Cluster → Get-ClusterQuorum
5. NODE01：Add-ClusterFileServerRole → フォルダー → New-SmbShare -ScopeName → icacls
6. PC01：logon MINATO\tanaka → \\FS-CL\Data に書く → Move-ClusterGroup → NODE02 の電源を切る → 戻す

### つまずきやすい点

- MSiSCSI（イニシエーターのサービス）は既定で止まっている。New-IscsiTargetPortal の前に起動する
- InitiatorIds に入っていないノードからは、ターゲットが見えない（Connect-IscsiTarget は「hidden from login」）
- -IsPersistent $true を付けないと、再起動したら iSCSI の接続が戻らない
- ディスクの初期化とフォーマットは 1 台（NODE01）でだけ。もう 1 台では「オフライン」のまま見えていればよい
- ローカルの Administrator では New-Cluster が「Access is denied」（AD にコンピューターオブジェクト MINATO-CL を作れない）
- 監視なしの 2 ノードでは、票を持っているノードが急に落ちるとクォーラムを失ってクラスター全体が止まる
- 共有は -ScopeName FS-CL で出す。\\NODE01 ではなく \\FS-CL で見える

### 確認項目

- [ ] STOR01：(Get-IscsiServerTarget -TargetName CLUSTER).Status が Connected、Sessions に 2 つのノード
- [ ] NODE01：Get-ClusterNode が 2 台とも Up、Get-ClusterQuorum が Cluster Disk 1
- [ ] DC01：Resolve-DnsName minato-cl.minato.local・fs-cl.minato.local が .50・.51
- [ ] PC01：\\FS-CL\Data に report.txt を書ける。net view \\FS-CL に Data
- [ ] Move-ClusterGroup FS-CL -Node NODE02 のあとも、PC01 で report.txt が読める
- [ ] NODE02 の電源を切ると FS-CL が NODE01 に戻り（イベント 1135）、PC01 から使える

<!--SEC 127-->
## お題 127 メールとプロキシ（Postfix・Squid）

社内からインターネットには直接出られず、出られるのは PROXY01（Web）と MAIL01（メール）だけです。PROXY01 に Squid を立てて PC とサーバーの Web を中継し、ゲームサイトは止めます。MAIL01 に Postfix を立てて、社内あてのメールを配り、取引先（example.net）あてのメールは外へ送ります。業務サーバー APP01 は、アラートのメールを MAIL01 に渡すだけにします。

### 機器と配線

機器：GW-RT（ルーター。インターネット側の Gi0/2 にアクセスリスト TO-INTERNET。設定済み）、SW-SRV・SW-CL（L2 スイッチ。設定不要）、DNS01（DNS サーバー。社内と外の名前、minato.local の MX。10.127.10.53）、MAIL01・PROXY01・APP01（Rocky Linux 9。入れたばかり。10.127.10.25・.30・.21）、PC01（Windows 11。10.127.20.101）、EXT01（インターネット側。www.example.com などの Web と取引先のメールサーバー mail.example.net。203.0.113.10）。MAIL01 にはユーザー ops1（Ops#Mail2026）がいます。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 ・ 0/1 | SW-SRV ・ SW-CL | GigabitEthernet0/1 |
| 2 | GW-RT | GigabitEthernet0/2 | EXT01 | Ethernet0 |
| 3 | SW-SRV | FastEthernet0/1 〜 0/4 | DNS01 ・ MAIL01 ・ PROXY01 ・ APP01 | Ethernet0 |
| 4 | SW-CL | FastEthernet0/1 | PC01 | Ethernet0 |

### 要件

1. PROXY01：Squid（3128/tcp）を立てる。使えるのは社内の 2 つのセグメント（10.127.10.0/24・10.127.20.0/24）だけ。.games.example は禁止
2. PC01：プロキシを通して Web を見る（直接は出られないことも確かめる）
3. MAIL01・APP01：dnf もプロキシを通す（公開ミラーに届くように）
4. MAIL01：Postfix で minato.local あてのメールを受け取り、ホームの Maildir に配る。admin あては ops1 に配る。中継するのは自分とサーバーのセグメントからだけ
5. APP01：自分ではメールを受け取らず、すべて MAIL01 に渡す（null client）
6. APP01 から取引先 partner@example.net あてのメールが EXT01 に届く。PC01 から社外あての中継は断られる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| squid.conf | acl localnet src 10.127.10.0/24・10.127.20.0/24（既定の localnet は消す）、acl blocked dstdomain .games.example、http_access deny blocked を allow localnet の前に、http_port 3128 |
| firewalld | PROXY01：squid。MAIL01：smtp |
| dnf | /etc/dnf/dnf.conf に proxy=http://proxy01.minato.local:3128 |
| MAIL01 main.cf | myhostname mail01.minato.local、mydomain minato.local、myorigin $mydomain、inet_interfaces all、mydestination $myhostname, localhost.$mydomain, localhost, $mydomain、mynetworks 127.0.0.0/8, 10.127.10.0/24、home_mailbox Maildir/ |
| aliases | admin: ops1 → newaliases |
| APP01 main.cf | relayhost [mail01.minato.local]、inet_interfaces loopback-only、mydestination（空）、myorigin $mydomain |

### 進める順番

1. PROXY01：squid → squid.conf を直す → squid -k parse → 起動 → firewalld → ss -lntp
2. PC01：直接の Invoke-WebRequest が失敗 → -Proxy で 200、games は Access Denied → access.log
3. MAIL01・APP01：dnf.conf に proxy= → dnf install -y postfix s-nail
4. MAIL01：postconf -e → aliases → newaliases → postfix check → 起動 → firewalld
5. APP01：postconf -e → 起動 → mail で admin@minato.local に送る → MAIL01 の Maildir
6. APP01 から partner@example.net、PC01 から Send-MailMessage で社外あて

### つまずきやすい点

- squid.conf は上から順に評価される。deny blocked を allow localnet より前に置く。書いたら squid -k parse（つづりを間違えると FATAL: Invalid ACL type）
- Squid の既定の localnet は 8 つのプライベートの範囲全部。要件に合わせて消して書き直す
- サーバーの dnf はプロキシの設定がないと、公開ミラーに届かず Curl error (28)
- mydestination に入っているドメインあてだけが「自分あて」。それ以外は中継（relay）になり、mynetworks の外からは「Relay access denied」
- mynetworks にホストのビットを立てて書く（10.127.10.1/24）と postfix check がエラー
- Maildir/ の / を忘れると mbox（1 つのファイル）になる
- null client は inet_interfaces = loopback-only と mydestination を空に。relayhost の [ ] は「MX を引かずにその名前へ」

### 確認項目

- [ ] PROXY01：ss -lntp に squid の 3128。access.log に TCP_MISS/200 と TCP_DENIED/403
- [ ] PC01：-Proxy で www.example.com が 200、www.games.example は Access Denied
- [ ] MAIL01：postconf -n に home_mailbox = Maildir/。postalias -q admin hash:/etc/aliases が ops1
- [ ] APP01 から admin あて：APP01 の maillog に relay=mail01.minato.local…status=sent、MAIL01 で /home/ops1/Maildir/new に届く
- [ ] APP01 から partner@example.net：MAIL01 の maillog に relay=mail.example.net[203.0.113.10]、EXT01 に届く
- [ ] PC01 から社外あての Send-MailMessage は Relay access denied

<!--SEC 128-->
## お題 128 Pacemaker の HA クラスター（VIP と Apache）

2 台の Linux（NODE1・NODE2）で HA クラスター webcluster を作り、Web（www.minato.local）を片方で動かします。仮想 IP 10.128.10.100 と Apache をまとめたグループを、Pacemaker が動かすノードを決め、止まったら相手に移します。お題 126 の Windows のクラスターと同じ考え方を、Linux の道具（pcs・corosync・pacemaker）でやります。

### 機器と配線

機器：GW-RT（ルーター。設定済み）、SW-SRV・SW-CL（L2 スイッチ。設定不要）、DNS01（DNS サーバー。www.minato.local は 10.128.10.100。10.128.10.53）、NODE1・NODE2（Rocky Linux 9。入れたばかり。10.128.10.11・.12）、CL01（Rocky Linux 9。確認用。10.128.20.50）。NODE1・NODE2 の /var/www/html/index.html に、それぞれ「served by node1」「served by node2」と書いてあります。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 ・ 0/1 | SW-SRV ・ SW-CL | GigabitEthernet0/1 |
| 2 | SW-SRV | FastEthernet0/1 ・ 0/2 ・ 0/3 | DNS01 ・ NODE1 ・ NODE2 | Ethernet0 |
| 3 | SW-CL | FastEthernet0/1 | CL01 | Ethernet0 |

### 要件

1. NODE1・NODE2：HighAvailability リポジトリを有効にし、pcs・pacemaker・fence-agents-all・httpd を入れる。firewalld で high-availability と http を許可する。hacluster のパスワードを決めて pcsd を動かす
2. NODE1 から 2 台を認証し、クラスター webcluster を作って起動する（再起動しても自動で参加する）
3. STONITH（フェンシング）は演習では無効にする（本番では必ず使う理由を説明できるようにする）
4. Apache の状態を Pacemaker が見られるように、両ノードで server-status をローカルからだけ見せる
5. リソースグループ webgroup = VIP（IPaddr2、10.128.10.100/24）＋ WEB（apache）。httpd は Pacemaker に任せ、systemctl では有効にしない
6. CL01 から http://www.minato.local/ が見える。standby・move・ノードの停止で相手に切り替わる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| リポジトリ | dnf config-manager --set-enabled highavailability |
| パッケージ | pcs・pacemaker・fence-agents-all・httpd |
| hacluster | パスワード Ha#Pass2026（echo 'hacluster:Ha#Pass2026' \| chpasswd） |
| firewalld | high-availability・http |
| クラスター | pcs host auth node1.minato.local node2.minato.local -u hacluster、pcs cluster setup webcluster … --start --enable |
| プロパティ | stonith-enabled=false |
| server-status | /etc/httpd/conf.d/status.conf：`<Location /server-status>` SetHandler server-status・Require local |
| リソース | VIP：ocf:heartbeat:IPaddr2 ip=10.128.10.100 cidr_netmask=24 op monitor interval=30s。WEB：ocf:heartbeat:apache configfile=/etc/httpd/conf/httpd.conf statusurl="http://127.0.0.1/server-status" op monitor interval=1min。どちらも --group webgroup |

### 進める順番

1. NODE1・NODE2：リポジトリ → パッケージ → chpasswd → pcsd を起動 → firewalld
2. NODE1：pcs host auth → pcs cluster setup → pcs status
3. NODE1：pcs property set stonith-enabled=false
4. NODE1・NODE2：status.conf
5. NODE1：pcs resource create VIP … → WEB … → pcs status resources → ip -4 a
6. CL01 で curl → pcs node standby → curl → unstandby → pcs resource move → NODE1 の電源を切る → 戻す

### つまずきやすい点

- pcs は HighAvailability リポジトリにある（無効のままだと No match for argument: pcs）
- pcs host auth は 2224/tcp。firewalld で high-availability を許可していないと No route to host
- STONITH が有効でフェンスの装置が無いと、リソースは 1 つも起動しない（Stopped のまま）
- apache のリソースは server-status で生きているかを見る。無いと「Failed to access httpd status page.」で失敗し、失敗の記録（fail count）が残る。直したら pcs resource cleanup
- 2 ノードのクラスターは two_node: 1 で、片方だけでもクォーラムを保つ
- pcs resource move は、移したあと制約（cli-prefer）を残すことがある。pcs constraint で確かめ、要らなければ pcs resource clear
- resource-stickiness が 1 以上だと、戻ったノードに自動では戻らない（いまのノードに居続ける）

### 確認項目

- [ ] pcs status に Online: [ node1.minato.local node2.minato.local ]、webgroup の VIP・WEB が Started
- [ ] pcs quorum status に Quorate: Yes、Flags に 2Node
- [ ] 動いているノードの ip -4 a に 10.128.10.100/24 … secondary
- [ ] CL01 の curl http://www.minato.local/ に served by node1（standby のあと served by node2）
- [ ] NODE1 の電源を切ると NODE2 が引き継ぎ、電源を入れると NODE1 がクラスターに戻る
- [ ] pcs constraint に cli- で始まる制約が残っていない

<!--SEC 129-->
## お題 129 Java の 3 層（Apache → Tomcat → PostgreSQL）

業務アプリ minato-order を 3 層で動かします。入口は DMZ の WEB01（Apache）で、/order/ だけを AP の APP01（Tomcat）に転送します。Tomcat の上のアプリは、DB の DB01（PostgreSQL）に JDBC でつなぎます。層ごとに「誰から受け付けるか」を絞り、DB のパスワードは Tomcat だけが読めるファイルに置きます。

### 機器と配線

機器：GW-RT（ルーター。4 つのセグメントをつなぐ。設定済み）、SW-DMZ・SW-AP・SW-DB・SW-CL（L2 スイッチ。設定不要）、DNS01（DNS サーバー。www.minato.local は WEB01。10.129.10.53）、WEB01（Rocky Linux 9。DMZ。10.129.10.21）、APP01（Rocky Linux 9。AP。10.129.20.21）、DB01（Rocky Linux 9。DB。10.129.30.11）、CL01（Rocky Linux 9。利用者。10.129.100.50）。APP01 の /root に minato-order.war・schema.sql・app.properties.sample が届いています。

| # | 機器 A | ポート | 機器 B | ポート |
| --- | --- | --- | --- | --- |
| 1 | GW-RT | GigabitEthernet0/0 ・ 0/1 ・ 0/2 ・ 0/3 | SW-DMZ ・ SW-AP ・ SW-DB ・ SW-CL | GigabitEthernet0/1 |
| 2 | SW-DMZ | FastEthernet0/1 ・ 0/2 | DNS01 ・ WEB01 | Ethernet0 |
| 3 | SW-AP・SW-DB・SW-CL | FastEthernet0/1 | APP01 ・ DB01 ・ CL01 | Ethernet0 |

### 要件

1. DB01：PostgreSQL を入れて初期化する。データベース appdb（所有者 app）とユーザー app を作る。ネットワークから受け付け、APP01 からだけ scram-sha-256 のパスワードで接続できる
2. APP01：psql で schema.sql を流し、表 orders を作る（ユーザー app で）
3. APP01：Tomcat を入れ、minato-order.war を置く。/etc/minato/app.properties に DB の接続先を書き、root と tomcat だけが読める（640・root:tomcat）ようにする。8080/tcp を許可する
4. WEB01：Apache で /order/ を http://app01.minato.local:8080/minato-order/ に転送する。SELinux は有効のまま
5. CL01 から http://www.minato.local/order/ で注文の一覧が見え、注文を追加（POST）できる

### パラメータシート

| 項目 | 値 |
| --- | --- |
| DB01 | postgresql-server、postgresql-setup --initdb、listen_addresses = '*'、password_encryption = scram-sha-256 |
| pg_hba.conf | `host  appdb  app  10.129.20.21/32  scram-sha-256` を最後に足す |
| DB | CREATE USER app WITH PASSWORD 'App#Db2026'、CREATE DATABASE appdb OWNER app |
| firewalld | DB01：postgresql。APP01：8080/tcp。WEB01：http |
| app.properties | db.url=jdbc:postgresql://db01.minato.local:5432/appdb、db.user=app、db.password=App#Db2026（root:tomcat 640） |
| Tomcat | tomcat、/var/lib/tomcat/webapps/minato-order.war |
| WEB01 | /etc/httpd/conf.d/order.conf：ProxyPass・ProxyPassReverse /order/ http://app01.minato.local:8080/minato-order/、setsebool -P httpd_can_network_connect 1 |

### 進める順番

1. DB01：postgresql-server → initdb → postgresql.conf の 2 行 → pg_hba.conf → 起動 → sudo -u postgres psql で USER と DATABASE → firewalld
2. APP01：postgresql（クライアント）→ psql -h db01… -f /root/schema.sql → \dt
3. APP01：tomcat → app.properties（sed で見本を置き換え）→ chown・chmod → war を置く → 起動 → curl localhost:8080 → firewalld
4. WEB01：httpd → order.conf → httpd -t → setsebool → 起動 → firewalld → curl
5. CL01 から一覧と POST → DB01 で件数を確かめる

### つまずきやすい点

- initdb する前の postgresql は起動しない（journalctl に postgresql-setup --initdb の案内）
- 既定の listen_addresses は localhost だけ。ネットワークからは Connection refused
- pg_hba.conf に合う行が無いと「no pg_hba.conf entry for host …」。上から順に見て、最初に合った行で決まる
- password_encryption を scram-sha-256 にする前に作ったユーザーは md5 で保存されている。ALTER USER でパスワードを入れ直す
- sudo -u postgres psql は peer 認証（OS のユーザー名で入る）。root のまま psql すると role "root" does not exist
- app.properties を 600 にすると tomcat ユーザーが読めず 500（Permission denied）
- SELinux は httpd からほかのサーバーへの接続を止める（503、audit.log に name_connect の denied）。httpd_can_network_connect

### 確認項目

- [ ] DB01：ss -lntp に 0.0.0.0:5432。sudo -u postgres psql -l に appdb（Owner app）
- [ ] APP01：psql -h db01.minato.local -U app -d appdb -c '\dt' に orders
- [ ] APP01：ls -l /etc/minato/app.properties が -rw-r----- root tomcat。curl http://localhost:8080/minato-order/health が OK db=appdb user=app
- [ ] WEB01：curl http://localhost/order/ に orders: 3
- [ ] CL01：POST で created id=4、一覧に 4,pen,3。DB01 の SELECT count(*) が 4
- [ ] WEB01 に postgresql（クライアント）を入れて psql -h db01.minato.local -U app -d appdb すると no pg_hba.conf entry for host "10.129.10.21"（APP01 からだけ）
