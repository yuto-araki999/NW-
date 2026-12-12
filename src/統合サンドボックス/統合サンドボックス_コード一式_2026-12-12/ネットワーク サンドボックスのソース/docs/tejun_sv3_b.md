## お題 125 IIS と AD CS（社内 CA の証明書で HTTPS）

対象のパラシ：「お題125\_IISとADCS\_WindowsServer2022」（DC01・CA01・WEB01）、「…\_Windows11」（PC01）、「…\_Linuxサーバー」（LNX01）。CA01・WEB01・PC01 はドメイン参加済みで、WEB01 の C:\Sites\intranet にコンテンツがあります。CA01 には **ドメインの** Administrator（MINATO\Administrator）でサインインします。

### 作業の順番

1. **社内 CA**（CA01 の可変\_役割・機能・可変\_AD CS・可変\_サービス）
   - `Install-WindowsFeature -Name ADCS-Cert-Authority,ADCS-Web-Enrollment -IncludeManagementTools`
   - `Install-AdcsCertificationAuthority -CAType EnterpriseRootCA -CACommonName ＜CA の名前＞ -KeyLength ＜鍵の長さ＞ -HashAlgorithmName ＜ハッシュ＞ -ValidityPeriod Years -ValidityPeriodUnits ＜年＞ -Force`
   - `Install-AdcsWebEnrollment -Force`（CA 証明書を http://ca01.minato.local/CertEnroll で配る）
   - 確認：`certutil -CAInfo` に Enterprise Root CA、`Get-CATemplate` に WebServer
   - ポイント：エンタープライズ CA は AD に情報を書くので、ローカルの Administrator では作れない（Enterprise Admins が要る）
2. **IIS とサイト**（WEB01 の可変\_役割・機能・可変\_IIS、DC01 の可変\_DNSレコード）
   - DC01：`Add-DnsServerResourceRecordCName -ZoneName minato.local -Name www -HostNameAlias web01.minato.local`
   - WEB01：`Install-WindowsFeature -Name Web-Server,Web-Windows-Auth -IncludeManagementTools`
   - WEB01：`New-Website -Name intranet -PhysicalPath C:\Sites\intranet -Port 80 -HostHeader www.minato.local`
   - 確認：`Get-Website`・`Get-WebBinding -Name intranet`
   - ポイント：ホスト名（HostHeader）付きのバインドは、その名前で来たときだけ。名前の無い Default Web Site とは同じ 80 番で並べる
3. **証明書を取って HTTPS に**（DC01 の可変\_証明書テンプレート、WEB01 の可変\_証明書・可変\_IIS）
   - DC01：`dsacls "CN=WebServer,CN=Certificate Templates,CN=Public Key Services,CN=Services,CN=Configuration,DC=minato,DC=local" /G "MINATO\WEB01$:CA;Enroll"`
   - WEB01：`$r = Get-Certificate -Template WebServer -DnsName www.minato.local,web01.minato.local -SubjectName CN=www.minato.local -CertStoreLocation Cert:\LocalMachine\My` → `$r.Status` が Issued
   - WEB01：`$t = $r.Certificate.Thumbprint` → `New-WebBinding -Name intranet -Protocol https -Port 443 -HostHeader www.minato.local -SslFlags 1` → `(Get-WebBinding -Name intranet -Protocol https).AddSslCertificate($t, 'My')`
   - 確認：`Get-ChildItem Cert:\LocalMachine\My` に CN=www.minato.local（発行者 MINATO-CA）
   - ポイント：WebServer テンプレートは、既定ではコンピューターに登録（Enroll）の権限が無い。SAN（DnsName）に、利用者が打つ名前を必ず入れる。-SslFlags 1 は SNI
4. **Windows 認証**（WEB01 の可変\_IIS の認証）
   - `Set-WebConfigurationProperty -Filter /system.webServer/security/authentication/anonymousAuthentication -Name enabled -Value false -PSPath IIS:\ -Location intranet`
   - `Set-WebConfigurationProperty -Filter /system.webServer/security/authentication/windowsAuthentication -Name enabled -Value true -PSPath IIS:\ -Location intranet`
5. **PC01 で開く**
   - `gpupdate /force`（エンタープライズ CA の証明書は、ドメインのコンピューターの「信頼されたルート」に自動で入る）→ MINATO\tanaka でサインインして https://www.minato.local/
6. **LNX01 で開く**（LNX01 の可変\_設定ファイルの /etc/pki/ca-trust/source/anchors/minato-ca.crt）
   - `curl -s -o /etc/pki/ca-trust/source/anchors/minato-ca.crt http://ca01.minato.local/CertEnroll/ca01.minato.local_MINATO-CA.crt` → `update-ca-trust`
   - 確認：`trust list | grep -i minato`
   - ポイント：ドメインの外のコンピューターは CA を自動では信頼しない。anchors に置いて update-ca-trust

### 確認

- お題集のお題 125 の確認項目（PC01 の tanaka で 200、LNX01 の curl は 401 で証明書のエラーなし、`--ntlm -u` で MINATO Intranet、W3C ログに tanaka）

## お題 126 Windows フェイルオーバークラスタ（iSCSI の共有ディスク）

対象のパラシ：「お題126\_Windowsフェイルオーバークラスタ\_WindowsServer2022」（DC01・STOR01・NODE01・NODE02）と「…\_Windows11」（PC01）。STOR01・NODE01・NODE02・PC01 はドメイン参加済みです。クラスターを作るところ（手順 4 から）は **ドメインの** Administrator でサインインします。

### 作業の順番

1. **iSCSI ターゲット**（STOR01 の可変\_役割・機能・可変\_iSCSI仮想ディスク・可変\_iSCSIターゲット）
   - `Install-WindowsFeature -Name FS-iSCSITarget-Server -IncludeManagementTools` → `New-Item -ItemType Directory -Path D:\iSCSI`
   - シートの行ごとに `New-IscsiVirtualDisk -Path ＜パス＞ -SizeBytes ＜サイズ＞`
   - `New-IscsiServerTarget -TargetName CLUSTER -InitiatorIds "IQN:＜NODE01 の IQN＞","IQN:＜NODE02 の IQN＞"`
   - `Add-IscsiVirtualDiskTargetMapping -TargetName CLUSTER -Path ＜パス＞`（Witness → Data の順。LUN 0・1 になる）
   - ポイント：InitiatorIds に無いコンピューターからはディスクが見えない。IQN は各ノードの `(Get-InitiatorPort).NodeAddress`
2. **iSCSI イニシエーターとクラスターの機能**（NODE01・NODE02 の可変\_サービス・可変\_iSCSIイニシエーター・可変\_役割・機能）
   - `Start-Service MSiSCSI` → `Set-Service MSiSCSI -StartupType Automatic`
   - `New-IscsiTargetPortal -TargetPortalAddress ＜STOR01 の IP＞` → `Connect-IscsiTarget -NodeAddress ＜ターゲットの IQN＞ -IsPersistent $true`
   - `Install-WindowsFeature -Name Failover-Clustering -IncludeManagementTools`
   - 確認：`Get-IscsiSession`・`Get-Disk` に 1 GB と 100 GB
   - ポイント：`-IsPersistent $true` を付けないと、再起動で接続が消える
3. **ディスクを初期化**（NODE01 だけ。可変\_ディスク）
   - `Set-Disk -Number ＜番号＞ -IsOffline $false` → `Initialize-Disk -Number ＜番号＞ -PartitionStyle GPT` → `New-Partition -DiskNumber ＜番号＞ -UseMaximumSize -DriveLetter ＜ドライブ＞` → `Format-Volume -DriveLetter ＜ドライブ＞ -FileSystem NTFS -NewFileSystemLabel ＜ラベル＞ -Confirm:$false`
   - ポイント：共有ディスクは 1 台のノードだけで初期化する。両方で書くと壊れる
4. **検証してクラスターを作る**（可変\_クラスター、DC01 の可変\_コンピューター・可変\_DNSレコード）
   - `Test-Cluster -Node NODE01,NODE02`（警告は読んでから進む）
   - `New-Cluster -Name MINATO-CL -Node NODE01,NODE02 -StaticAddress ＜クラスターの IP＞`
   - 確認：`Get-ClusterNode` が 2 台とも Up、`Get-ClusterQuorum` が Cluster Disk 1（小さい方が自動で監視になる）
   - ポイント：New-Cluster はコンピューターアカウント MINATO-CL（CNO）を AD に作るので、ドメインのアカウントで実行する
5. **ファイルサーバーの役割と共有**（可変\_クラスターの役割・共有）
   - `Add-ClusterFileServerRole -Name FS-CL -Storage "Cluster Disk 2" -StaticAddress ＜役割の IP＞`
   - `New-Item -ItemType Directory -Path E:\Shares\Data`
   - `New-SmbShare -Name Data -Path E:\Shares\Data -ScopeName FS-CL -FullAccess "MINATO\Domain Admins" -ChangeAccess "MINATO\Domain Users"`
   - `icacls E:\Shares\Data /grant "MINATO\Domain Users:(OI)(CI)M"`
   - ポイント：-ScopeName を FS-CL にすると、役割と一緒にノードを移る共有になる。共有の権限と NTFS の権限の両方が要る

### 確認

- お題集のお題 126 の確認項目（PC01 の `\\FS-CL\Data` に書ける、`Move-ClusterGroup FS-CL -Node NODE02` のあとも読める、NODE02 の電源を切ると NODE01 に戻る）

## お題 127 メールとプロキシ（Postfix・Squid）

対象のパラシ：「お題127\_メールとプロキシ\_Linuxサーバー」（MAIL01・PROXY01・APP01・EXT01）、「…\_Windows11」（PC01）、「…\_端末\_DNSサーバー」（DNS01）。インターネットに出られるのは PROXY01（Web）と MAIL01（SMTP）だけです（GW-RT のアクセスリスト）。EXT01 と DNS01 は設定済みです。

### 作業の順番

1. **Squid**（PROXY01 の可変\_パッケージ・サービス・可変\_設定ファイルの /etc/squid/squid.conf・可変\_firewalld）
   - `dnf install -y squid`
   - `/etc/squid/squid.conf`：変更（差分）：最初からある acl localnet の行を消し、社内の 2 セグメントの localnet と blocked（.games.example）を足す。`http_access allow localnet` の前に `http_access deny blocked`
   - 検査 `squid -k parse` → `systemctl enable --now squid` → `firewall-cmd --permanent --add-service=squid` → `firewall-cmd --reload`
   - 確認：`ss -lntp | grep 3128`
   - ポイント：http\_access は上から順に見て、最初に合った行で決まる。deny を allow より上に書く
2. **PC01 で試す**
   - `Invoke-WebRequest -Uri http://www.example.com/ -UseBasicParsing -Proxy http://proxy01.minato.local:3128`
   - 確認：PROXY01 の `tail /var/log/squid/access.log` に TCP\_MISS/200 と TCP\_DENIED/403
3. **dnf もプロキシ経由**（MAIL01・APP01 の可変\_設定ファイルの /etc/dnf/dnf.conf）
   - `/etc/dnf/dnf.conf`：変更（差分）：proxy= の行を足す → `dnf install -y postfix s-nail`
4. **Postfix（MAIL01）**（MAIL01 の可変\_設定ファイルの /etc/postfix/main.cf・/etc/aliases、可変\_firewalld）
   - main.cf の「+」の行を 1 行ずつ `postconf -e '＜名前＞ = ＜値＞'`（エディターで直してもよい）
   - `/etc/aliases`：変更（差分）→ `newaliases`
   - 検査 `postfix check` → `systemctl enable --now postfix` → `firewall-cmd --permanent --add-service=smtp` → `firewall-cmd --reload`
   - 確認：`postconf -n`・`postalias -q admin hash:/etc/aliases`
   - ポイント：mydestination は「自分あてとして配るドメイン」、mynetworks は「中継してよい送り元」。mynetworks にクライアントのセグメントを入れるとオープンリレーに近づく
5. **Postfix（APP01、送るだけ）**（APP01 の可変\_設定ファイルの /etc/postfix/main.cf）
   - main.cf の「+」の行を `postconf -e` で（relayhost = [mail01.minato.local]、inet\_interfaces = loopback-only、mydestination は空）
   - `systemctl enable --now postfix`
   - ポイント：relayhost の [ ] は「MX を引かずにこの名前の A レコードへ送る」

### 確認

- お題集のお題 127 の確認項目（APP01 から admin あてが MAIL01 の ops1 の Maildir に届く、partner@example.net にも届く、PC01 からの社外あては Relay access denied）

## お題 128 Pacemaker の HA クラスター

対象のパラシ：「お題128\_PacemakerのHAクラスター\_Linuxサーバー」（NODE1・NODE2・CL01）と「…\_端末\_DNSサーバー」（DNS01）。NODE1・NODE2 の index.html と DNS01 の www.minato.local（VIP）は用意されています。

### 作業の順番

1. **両ノードの準備**（NODE1・NODE2 の可変\_設定ファイルの rocky-addons.repo・可変\_パッケージ・サービス・可変\_firewalld）
   - `dnf config-manager --set-enabled highavailability`（rocky-addons.repo の enabled が 1 になる）
   - `dnf install -y pcs pacemaker fence-agents-all httpd`
   - `echo 'hacluster:＜パスワード＞' | chpasswd` → `systemctl enable --now pcsd`
   - `firewall-cmd --permanent --add-service=high-availability --add-service=http` → `firewall-cmd --reload`
   - ポイント：httpd は systemctl で enable しない。起動と停止は Pacemaker に任せる
2. **クラスターを作る**（NODE1 だけ。可変\_設定ファイルの corosync.conf・authkey）
   - `pcs host auth node1.minato.local node2.minato.local -u hacluster -p '＜パスワード＞'`
   - `pcs cluster setup webcluster node1.minato.local node2.minato.local --start --enable`
   - 確認：`pcs status`・`pcs quorum status`（2Node）
   - ポイント：corosync.conf と authkey は pcs が両ノードに配る。手では書かない
3. **STONITH**
   - `pcs property set stonith-enabled=false`（演習だけ。本番はフェンス装置を設定する）
4. **server-status**（NODE1・NODE2 の可変\_設定ファイルの /etc/httpd/conf.d/status.conf）
   - `/etc/httpd/conf.d/status.conf`：新規（両ノード）→ 検査 `httpd -t`
   - ポイント：リソース apache の監視は statusurl を見る。片方のノードに無いと、そのノードでは動けない
5. **リソース**（NODE1 だけ）
   - `pcs resource create VIP ocf:heartbeat:IPaddr2 ip=10.128.10.100 cidr_netmask=24 op monitor interval=30s --group webgroup`
   - `pcs resource create WEB ocf:heartbeat:apache configfile=/etc/httpd/conf/httpd.conf statusurl="http://127.0.0.1/server-status" op monitor interval=1min --group webgroup`
   - 確認：`pcs status resources`、動いているノードの `ip -4 a` に 10.128.10.100
   - ポイント：グループは書いた順に起動し、逆の順に止める。VIP → WEB の順
6. **切り替え**
   - `pcs node standby node1.minato.local` → `pcs node unstandby node1.minato.local`
   - `pcs resource move webgroup ＜ノード＞` のあとは `pcs resource clear webgroup`
   - ポイント：move と ban は cli- で始まる制約を残す。`pcs constraint` で確かめて clear する

### 確認

- お題集のお題 128 の確認項目（CL01 の curl が standby で node2 に替わる、NODE1 の電源を切ると NODE2 が引き継ぐ、cli- の制約が残っていない）

## お題 129 Java の 3 層（Apache → Tomcat → PostgreSQL）

対象のパラシ：「お題129\_Javaの3層\_Linuxサーバー」（WEB01・APP01・DB01・CL01）と「…\_端末\_DNSサーバー」（DNS01）。APP01 の /root に minato-order.war・schema.sql・app.properties.sample が届いています。DB → AP → Web の順に、下の層から作ります。

### 作業の順番

1. **PostgreSQL**（DB01 の可変\_パッケージ・サービス・可変\_設定ファイルの postgresql.conf・pg\_hba.conf・可変\_firewalld）
   - `dnf install -y postgresql-server` → `postgresql-setup --initdb`
   - `/var/lib/pgsql/data/postgresql.conf`：変更（差分）：listen\_addresses = '\*'、password\_encryption = scram-sha-256
   - `/var/lib/pgsql/data/pg_hba.conf`：変更（差分）：「+」の行を足す
   - `systemctl enable --now postgresql`
   - `sudo -u postgres psql -c "CREATE USER app WITH PASSWORD '＜パスワード＞';"` → `sudo -u postgres psql -c 'CREATE DATABASE appdb OWNER app;'`
   - `firewall-cmd --permanent --add-service=postgresql` → `firewall-cmd --reload`
   - 確認：`ss -lntp | grep 5432`・`sudo -u postgres psql -l`
   - ポイント：pg\_hba.conf は上から順に見る。password\_encryption を scram-sha-256 にしてからユーザーを作る（先に作るとパスワードが md5 で保存される）
2. **表を作る**（APP01）
   - `dnf install -y postgresql` → `psql -h db01.minato.local -U app -d appdb -f /root/schema.sql`（パスワードを聞かれる）
   - 確認：`psql -h db01.minato.local -U app -d appdb -c '\dt'` に orders
3. **Tomcat とアプリ**（APP01 の可変\_パッケージ・サービス・可変\_設定ファイルの /etc/minato/app.properties・可変\_firewalld）
   - `dnf install -y tomcat` → `mkdir -p /etc/minato`
   - `/etc/minato/app.properties`：新規（sample の DB\_HOST などをシートの値に置き換える）→ `chown root:tomcat` → `chmod 640`
   - `cp /root/minato-order.war /var/lib/tomcat/webapps/` → `systemctl enable --now tomcat`
   - `firewall-cmd --permanent --add-port=8080/tcp` → `firewall-cmd --reload`
   - 確認：`curl -s http://localhost:8080/minato-order/health` が OK
   - ポイント：Tomcat はユーザー tomcat で動く。パスワードを書いたファイルは tomcat だけが読めるようにする
4. **Apache で中継**（WEB01 の可変\_パッケージ・サービス・可変\_設定ファイルの /etc/httpd/conf.d/order.conf・可変\_SELinux・可変\_firewalld）
   - `dnf install -y httpd` → `/etc/httpd/conf.d/order.conf`：新規 → 検査 `httpd -t`
   - SELinux：`setsebool -P httpd_can_network_connect 1`
   - `systemctl enable --now httpd` → `firewall-cmd --permanent --add-service=http` → `firewall-cmd --reload`
   - 確認：`curl -s http://localhost/order/`
   - ポイント：SELinux は httpd がほかのサーバーの 8080 へつなぐのを既定で止める。止められると 503 になり、audit.log に denied

### 確認

- お題集のお題 129 の確認項目（CL01 の POST で created、DB01 の件数が増える、WEB01 から psql すると pg\_hba.conf で断られる）
