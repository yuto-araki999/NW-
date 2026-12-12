# サーバー編 3（お題 121〜129）

ファイル共有（NFS・Samba）・Linux の AD 参加・運用の仕組み・パッチ適用（社内リポジトリと WSUS）・IIS と AD CS・Windows フェイルオーバークラスタ・メールとプロキシ・Pacemaker・Java の 3 層の手順です。Linux はコマンドと設定ファイル、Windows は PowerShell で入れます。手順の「＜　＞」はパラシの値に置き換えます。設定ファイルは「書く → 検査 → 反映」の順で、検査で通らないうちは反映しません。

| やること | Linux（Rocky Linux 9） | Windows Server 2022 |
| --- | --- | --- |
| ファイル共有 | NFS（/etc/exports → `exportfs -r`）・Samba（smb.conf → `testparm`） | SMB 共有（`New-SmbShare`） |
| ログインの認証 | `realm join` → SSSD が AD に問い合わせる | ドメイン参加（`Add-Computer`） |
| 更新 | 社内リポジトリ（.repo）→ `dnf upgrade` | WSUS ＋ GPO → Windows Update |
| Web | Apache（conf.d → `httpd -t`） | IIS（`New-Website`・`New-WebBinding`） |
| CA を信頼する | anchors に置く → `update-ca-trust` | エンタープライズ CA は GPO で自動 |
| クラスター | Pacemaker（`pcs`） | フェールオーバー クラスタリング（`New-Cluster`） |

## お題 121 Linux のファイル共有 NFS・Samba

対象のパラシ：「お題121\_Linuxのファイル共有NFS・Samba\_Linuxサーバー」（FS01・WEB01・WEB02）と「…\_Windows11」（PC01）。各サーバーのコンソールに root で入って作業します。GW-RT（ルーター）とスイッチは設定済みです。

### 作業の順番

1. **ディスク（LVM）**（FS01 の可変\_ストレージ・可変\_設定ファイルの /etc/fstab）
   - `pvcreate /dev/vdb` → `vgcreate vgdata /dev/vdb` → `lvcreate -L 40G -n lvshare vgdata` → `mkfs.xfs /dev/vgdata/lvshare`
   - `/etc/fstab`：変更（差分）：「+」の行を足す → `systemctl daemon-reload` → `mount -a`
   - 確認：`df -hT /srv` が /dev/mapper/vgdata-lvshare xfs
   - ポイント：fstab は `mount -a` でエラーが出ないことを確かめてから再起動する。書き間違えたまま再起動すると起動が止まる
2. **NFS サーバー**（FS01 の可変\_パッケージ・サービス・可変\_ユーザーとグループの nfsbackup・可変\_設定ファイルの /etc/exports・可変\_firewalld）
   - `dnf install -y nfs-utils` → `useradd -u 1500 -M -s /sbin/nologin nfsbackup`
   - `mkdir -p /srv/nfs/web /srv/nfs/backup` → `chown nfsbackup:nfsbackup /srv/nfs/backup` → /srv/nfs/web/index.html を書く
   - `/etc/exports`：書き換え（全文）→ `systemctl enable --now nfs-server`（あとで exports を変えたときは `exportfs -r`）
   - firewalld：`firewall-cmd --permanent --add-service={nfs,mountd,rpc-bind}` → `firewall-cmd --reload`
   - 確認：`exportfs -v` に 2 つの共有
   - ポイント：all\_squash は「誰が書いても anonuid（nfsbackup）の持ち物になる」。root\_squash は root だけを nobody に置き換える
3. **NFS のマウントと Web**（WEB01・WEB02 の可変\_パッケージ・サービス・可変\_ストレージ・可変\_設定ファイルの /etc/fstab・可変\_SELinux・可変\_firewalld）
   - `dnf install -y nfs-utils httpd` → `mkdir -p /backup`
   - `/etc/fstab`：変更（差分）→ `systemctl daemon-reload` → `mount -a`
   - SELinux：`setsebool -P httpd_use_nfs on`
   - `systemctl enable --now httpd` → `firewall-cmd --permanent --add-service=http` → `firewall-cmd --reload`
   - 確認：`df -hT` に fs01:/srv/nfs/web と fs01:/srv/nfs/backup。`curl -s http://localhost/` に MINATO
   - ポイント：fstab の `_netdev` は「ネットワークが上がってからマウントする」。httpd が NFS のファイルを読むには SELinux のブール値も要る
4. **Samba**（FS01 の可変\_ユーザーとグループ・可変\_設定ファイルの /etc/samba/smb.conf・可変\_SELinux・可変\_firewalld）
   - `dnf install -y samba samba-client policycoreutils-python-utils`
   - グループとユーザー：`groupadd sales` → `useradd -G sales ＜ユーザー＞`（補助グループが「−」の人は `useradd ＜ユーザー＞`）
   - フォルダー：`mkdir -p /srv/samba/sales /srv/samba/public` → `chgrp sales /srv/samba/sales` → `chmod 2770 /srv/samba/sales` → /srv/samba/public/info.txt を書く
   - `/etc/samba/smb.conf`：書き換え（全文）→ 検査 `testparm -s`
   - Samba のパスワード：`smbpasswd -a ＜ユーザー＞`（2 回聞かれる。Linux のログインのパスワードとは別）
   - SELinux：`semanage fcontext -a -t samba_share_t '/srv/samba(/.*)?'` → `restorecon -Rv /srv/samba`
   - `systemctl enable --now smb` → `firewall-cmd --permanent --add-service=samba` → `firewall-cmd --reload`
   - ポイント：Samba で書けるかは「smb.conf の writable と valid users」と「Linux のファイルの権限」の両方で決まる。2770 の 2（setgid）で、新しいファイルもグループ sales になる

### 確認

- お題集のお題 121 の確認項目（WEB01 の /var/www/html は書き込めない、/backup のファイルは nfsbackup の持ち物、tanaka は sales に書けて sato は断られる、PC01 の net use）
- WEB01・WEB02 を再起動しても NFS が自動でマウントされる

## お題 122 Linux を Active Directory に参加させる

対象のパラシ：「お題122\_LinuxをActiveDirectoryに参加させる\_Linuxサーバー」（APP01・APP02・OPS01）と「…\_WindowsServer2022」（DC01）。DC01（minato.local、OU=LinuxServers、ユーザー tanaka・suzuki・sato、グループ Linux-Admins・Linux-Users）は設定済みです。APP01・APP02 のコンソールに root で入って作業します。

### 作業の順番

1. **DNS を DC01 に向ける**（可変\_ネットワークの DNS サーバー）
   - `nmcli con mod eth0 ipv4.dns ＜DC01 の IP＞` → `nmcli con up eth0`
   - 確認：`cat /etc/resolv.conf`
   - ポイント：AD の DC は DNS の SRV レコードで探す。DNS が DC01 を向いていないと realm は何も見つけられない
2. **パッケージ**（可変\_パッケージ・サービス）
   - `dnf install -y realmd` → `realm discover minato.local`（type: kerberos、server-software: active-directory、required-package の一覧）
   - `dnf install -y realmd sssd oddjob oddjob-mkhomedir adcli samba-common-tools krb5-workstation`
3. **ドメインに参加する**（DC01 の可変\_コンピューター・可変\_DNSレコード、APP01・APP02 の可変\_設定ファイルの sssd.conf・krb5.conf・authselect.conf）
   - `realm join --computer-ou="OU=LinuxServers,DC=minato,DC=local" -U Administrator minato.local`（ドメインの Administrator のパスワードを聞かれる）
   - sssd.conf・krb5.conf・authselect（sssd with-mkhomedir）は realm join が書く。手では書かない
   - 確認：`realm list`・`id tanaka@minato.local`、DC01 で `Get-ADComputer APP01`
   - ポイント：A と PTR のレコードは、参加したコンピューターが自分で登録する（動的更新）
4. **ログインできるグループ**（可変\_設定ファイルの /etc/sssd/sssd.conf の simple\_allow\_groups）
   - `realm deny --all` → `realm permit -g linux-admins@minato.local linux-users@minato.local`
   - 確認：`realm list` の login-policy が allow-permitted-logins、permitted-groups に 2 つ
   - ポイント：realm permit は sssd.conf を書き換えて sssd を再起動する。sssd.conf を手で直したときは `systemctl restart sssd`（権限は 600 のまま）
5. **sudo**（可変\_設定ファイルの /etc/sudoers.d/ad-admins）
   - `/etc/sudoers.d/ad-admins`：新規 → `chmod 440 /etc/sudoers.d/ad-admins` → 検査 `visudo -c`
   - ポイント：グループは % を付けて書く。visudo -c で通らない sudoers は、sudo そのものを止めてしまう

### 確認

- お題集のお題 122 の確認項目（OPS01 から tanaka で入るとホームができて sudo できる、suzuki は sudo できない、sato は入れない）
- APP02 でも同じ。`klist -k` にコンピューターアカウントの鍵

## お題 123 運用の仕組み（sysstat・logrotate・journald・容量監視）

対象のパラシ：「お題123\_運用の仕組み\_Linuxサーバー」（APP01）。APP01 のコンソールに root で入って作業します。minato-app（ユーザー minato）と /data（LVM）は用意されています。

### 作業の順番

1. **性能の記録（sysstat）**（可変\_パッケージ・サービス）
   - `dnf install -y sysstat` → `systemctl enable --now sysstat`
   - 確認：`systemctl list-timers` に sysstat-collect.timer。10 分たったら `sar -u`・`sar -r`・`sar -q`・`sar -d`
   - ポイント：記録するのは sysstat-collect.timer（10 分ごと）。`systemctl enable sysstat` で timer も一緒に有効になる
2. **ログのローテーション**（可変\_設定ファイルの /etc/logrotate.d/minato）
   - `/etc/logrotate.d/minato`：新規 → 検査 `logrotate -d /etc/logrotate.d/minato`（-d は試すだけで何も変えない）
   - 確認：`logrotate -vf /etc/logrotate.conf` のあと /var/log/minato に app.log-日付
   - ポイント：アプリがファイルを開いたままなので copytruncate（中身を写してから空にする）。設定ファイルは 644。グループやほかの人が書けると logrotate は読まない
3. **journald を残す**（可変\_設定ファイルの /etc/systemd/journald.conf.d/persistent.conf）
   - `mkdir -p /etc/systemd/journald.conf.d` → persistent.conf：新規 → `systemctl restart systemd-journald`
   - 確認：再起動のあと `journalctl --list-boots` に 2 つ
4. **容量の監視**（可変\_設定ファイルの /usr/local/bin/check\_disk.sh・check-disk.service・check-disk.timer、可変\_パッケージ・サービスの check-disk.timer）
   - `/usr/local/bin/check_disk.sh`：新規 → `chmod +x` → 手で 1 回実行
   - `/etc/systemd/system/check-disk.service`・`check-disk.timer`：新規 → `systemctl daemon-reload` → `systemctl enable --now check-disk.timer`
   - 確認：`systemctl list-timers` に check-disk.timer
   - ポイント：有効にするのは .timer。.service は timer に呼ばれて 1 回動く（Type=oneshot）。unit を書いたら daemon-reload

### 確認

- お題集のお題 123 の確認項目（/data を 87% まで埋めると `journalctl -t diskcheck` に WARNING。確かめたら消す）
- 再起動しても minato-app と check-disk.timer が動いている

## お題 124 パッチ適用（社内リポジトリと WSUS）

対象のパラシ：「お題124\_パッチ適用\_Linuxサーバー」（REPO01・APP01・APP02・DB01）、「…\_WindowsServer2022」（DC01・WSUS01）、「…\_Windows11」（PC01・PC02）。インターネットに出られるのは REPO01 と WSUS01 だけです。DC01 の OU（PCs の下の Pilot・Production）と PC のドメイン参加は済んでいます。

### 作業の順番

1. **社内リポジトリ**（REPO01 の可変\_パッケージ・サービス・可変\_firewalld）
   - `dnf install -y httpd`
   - `dnf reposync --repoid=baseos --repoid=appstream --newest-only --download-metadata -p /var/www/html/repos`
   - `systemctl enable --now httpd` → `firewall-cmd --permanent --add-service=http` → `firewall-cmd --reload`
   - 確認：`du -sh /var/www/html/repos/*` に baseos・appstream
   - ポイント：--download-metadata を付けないと repodata が無く、クライアントの dnf が読めない
2. **社内リポジトリに向ける**（APP01・APP02・DB01 の可変\_設定ファイルの /etc/yum.repos.d/internal.repo・rocky.repo・rocky-extras.repo）
   - `/etc/yum.repos.d/internal.repo`：新規
   - `dnf config-manager --set-disabled baseos appstream extras`（rocky.repo・rocky-extras.repo の enabled が 0 になる）
   - `dnf clean all` → 確認：`dnf repolist` が internal-baseos・internal-appstream だけ
3. **APP01 で先に試す**
   - `dnf check-update --security` → `dnf upgrade --security -y`
   - `dnf needs-restarting -r`（再起動が要るか）→ `reboot`
   - 確認：`uname -r` が新しいカーネル
4. **DB01 は版を固定してから更新、APP02 も更新**（DB01 の可変\_パッケージ・サービス・可変\_設定ファイルの /etc/dnf/plugins/versionlock.list）
   - DB01：`dnf install -y python3-dnf-plugin-versionlock` → `dnf versionlock add mariadb-server mariadb` → `dnf upgrade -y`
   - APP02：`dnf upgrade -y` → `dnf needs-restarting -r` → `reboot`
   - 確認：DB01 の `rpm -q mariadb-server` が 10.5.22 のまま、`dnf versionlock list` に 2 つ
   - ポイント：先に試したサーバーで問題が無いことを確かめてから、本番の順に広げる
5. **WSUS**（WSUS01 の可変\_役割・機能・可変\_WSUS・可変\_ディスク）
   - `Install-WindowsFeature -Name UpdateServices -IncludeManagementTools`
   - `& "C:\Program Files\Update Services\Tools\wsusutil.exe" postinstall CONTENT_DIR=D:\WSUS`
   - 同期元・製品・分類：`Set-WsusServerSynchronization -SyncFromMU`、`Get-WsusProduct | … | Set-WsusProduct`、`Get-WsusClassification | … | Set-WsusClassification`
   - 同期：`(Get-WsusServer).GetSubscription().StartSynchronization()`
   - グループ：`(Get-WsusServer).CreateComputerTargetGroup('Pilot')`・`('Production')`、決め方を Client（GPO の TargetGroup で決める）にする
   - ポイント：TargetingMode を Client にしないと、GPO の TargetGroup は無視される
6. **GPO で PC を WSUS へ**（DC01 の可変\_GPO）
   - `New-GPO -Name WSUS-Pilot | New-GPLink -Target 'OU=Pilot,OU=PCs,DC=minato,DC=local'`
   - シートの行ごとに `Set-GPRegistryValue -Name ＜GPO＞ -Key ＜キー＞ -ValueName ＜値の名前＞ -Type ＜型＞ -Value ＜値＞`
   - WSUS-Production も同じ（リンク先と TargetGroup が違う）
   - PC01・PC02：`gpupdate /force` → `UsoClient StartScan`
   - 確認：WSUS01 の `Get-WsusComputer` で PC01 が Pilot、PC02 が Production
   - ポイント：TargetGroup の名前は WSUS のグループ名と 1 文字も違わないこと。違うと Unassigned Computers に入る
7. **承認して入れる**（WSUS01 の可変\_WSUS の承認）
   - `Get-WsusUpdate -Classification Security -Approval Unapproved | … | Approve-WsusUpdate -Action Install -TargetGroupName Pilot`
   - PC01：`UsoClient StartScan` → `UsoClient StartInstall` → `Restart-Computer`

### 確認

- お題集のお題 124 の確認項目（PC01 の `Get-HotFix` に承認した KB、PC02 にはまだ入っていない）

## お題 125 IIS と AD CS（社内 CA の証明書で HTTPS）

対象のパラシ：「お題125\_IISとADCS\_WindowsServer2022」（DC01・CA01・WEB01）、「…\_Windows11」（PC01）、「…\_Linuxサーバー」（LNX01）。CA01・WEB01・PC01 はドメイン参加済みで、WEB01 の C:\\Sites\\intranet にコンテンツがあります。CA01 には **ドメインの** Administrator（MINATO\\Administrator）でサインインします。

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
   - `gpupdate /force`（エンタープライズ CA の証明書は、ドメインのコンピューターの「信頼されたルート」に自動で入る）→ MINATO\\tanaka でサインインして https://www.minato.local/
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
   - main.cf の「+」の行を `postconf -e` で（relayhost = \[mail01.minato.local\]、inet\_interfaces = loopback-only、mydestination は空）
   - `systemctl enable --now postfix`
   - ポイント：relayhost の \[ \] は「MX を引かずにこの名前の A レコードへ送る」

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
