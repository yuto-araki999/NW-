<!--SEC a121-->
## 解答例 お題 121 Linux のファイル共有 NFS・Samba

1. FS01：/dev/vdb を LVM（40 GB）にして /srv にマウント

FS01：

```
pvcreate /dev/vdb
vgcreate vgdata /dev/vdb
lvcreate -L 40G -n lvshare vgdata
mkfs.xfs /dev/vgdata/lvshare
echo '/dev/vgdata/lvshare  /srv  xfs  defaults  0 0' >> /etc/fstab
systemctl daemon-reload
mount -a
```

確認：

```
FS01# lsblk
FS01# df -hT /srv
```

2. FS01：NFS で /srv/nfs/web（読み取り専用）と /srv/nfs/backup（all_squash）を出す

FS01：

```
dnf install -y nfs-utils
useradd -u 1500 -M -s /sbin/nologin nfsbackup
mkdir -p /srv/nfs/web /srv/nfs/backup
chown nfsbackup:nfsbackup /srv/nfs/backup
echo '<h1>MINATO</h1>' > /srv/nfs/web/index.html
cat > /etc/exports <<'EOF'
/srv/nfs/web     10.121.10.0/24(ro,sync,root_squash)
/srv/nfs/backup  10.121.10.21(rw,sync,all_squash,anonuid=1500,anongid=1500) 10.121.10.22(rw,sync,all_squash,anonuid=1500,anongid=1500)
EOF
systemctl enable --now nfs-server
firewall-cmd --permanent --add-service={nfs,mountd,rpc-bind}
firewall-cmd --reload
```

確認：

```
FS01# exportfs -v
```

3. WEB01・WEB02：NFS を fstab でマウントし、httpd でそのまま公開する

WEB01・WEB02（どちらも同じ）：

```
dnf install -y nfs-utils httpd
mkdir -p /backup
echo 'fs01:/srv/nfs/web     /var/www/html  nfs  defaults,_netdev  0 0' >> /etc/fstab
echo 'fs01:/srv/nfs/backup  /backup        nfs  defaults,_netdev  0 0' >> /etc/fstab
systemctl daemon-reload
mount -a
setsebool -P httpd_use_nfs on
systemctl enable --now httpd
firewall-cmd --permanent --add-service=http
firewall-cmd --reload
```

確認：

```
WEB01# showmount -e fs01
WEB01# df -hT | grep nfs
WEB01# curl -s http://localhost/
WEB01# touch /var/www/html/x
WEB02# curl -s http://localhost/
WEB02# echo web02 > /backup/web02.txt
WEB02# ls -l /backup
FS01# ls -l /srv/nfs/backup
```

4. FS01：Samba で営業部の sales と全員の public を出す

FS01：

```
dnf install -y samba samba-client policycoreutils-python-utils
groupadd sales
useradd -G sales tanaka
useradd -G sales suzuki
useradd sato
mkdir -p /srv/samba/sales /srv/samba/public
chgrp sales /srv/samba/sales
chmod 2770 /srv/samba/sales
echo 'お知らせ' > /srv/samba/public/info.txt
cat > /etc/samba/smb.conf <<'EOF'
[global]
	workgroup = MINATO
	server string = FS01 Samba
	security = user
	passdb backend = tdbsam
	hosts allow = 127. 10.121.

[sales]
	comment = 営業部
	path = /srv/samba/sales
	valid users = @sales
	writable = yes
	create mask = 0660
	directory mask = 2770
	force group = sales

[public]
	comment = 全員向け
	path = /srv/samba/public
	read only = yes
EOF
testparm -s
smbpasswd -a tanaka      # パスワード Tanaka#121（2 回）
smbpasswd -a suzuki      # パスワード Suzuki#121（2 回）
smbpasswd -a sato      # パスワード Sato#121（2 回）
semanage fcontext -a -t samba_share_t '/srv/samba(/.*)?'
restorecon -Rv /srv/samba
systemctl enable --now smb
firewall-cmd --permanent --add-service=samba
firewall-cmd --reload
```

確認：

```
FS01# pdbedit -L
FS01# ls -Zd /srv/samba/sales
```

5. 確認：WEB01 から smbclient、PC01 から net use

確認：

```
WEB01# dnf install -y samba-client
WEB01# smbclient -L //fs01 -U tanaka%Tanaka#121
WEB01# echo report > /tmp/r.txt
WEB01# smbclient //fs01/sales -U tanaka%Tanaka#121 -c 'put /tmp/r.txt r.txt; ls'
WEB01# smbclient //fs01/sales -U sato%Sato#121 -c 'ls'
WEB01# smbclient //fs01/public -U sato%Sato#121 -c 'get info.txt /tmp/info.txt'
WEB01# cat /tmp/info.txt
PC01# net use S: \\10.121.10.10\sales /user:tanaka Tanaka#121
PC01# Set-Content S:\週報.txt -Value '今週の報告'
PC01# Get-ChildItem S:\
PC01# net use
FS01# ls -l /srv/samba/sales
```

考え方：NFS の権限は「exports のオプション（ro・root_squash・all_squash）」と「サーバーのファイルの持ち主・モード」の両方で決まります。Samba も同じで、smb.conf が書けると言っても Linux の権限が書けなければ書けません。どちらも SELinux（httpd_use_nfs・samba_share_t）がさらに上から絞ります。

<!--SEC a122-->
## 解答例 お題 122 Linux を Active Directory に参加させる

1. APP01・APP02 の DNS を DC01 に向ける

APP01・APP02（どちらも同じ）：

```
nmcli con mod eth0 ipv4.dns 10.122.10.11
nmcli con up eth0
```

確認：

```
APP01# cat /etc/resolv.conf
```

2. realm discover → 必要なパッケージを入れる

APP01・APP02（どちらも同じ）：

```
dnf install -y realmd
realm discover minato.local
dnf install -y realmd sssd oddjob oddjob-mkhomedir adcli samba-common-tools krb5-workstation
```

確認：

```
APP01# realm discover minato.local
```

3. realm join（コンピューターアカウントは OU=LinuxServers に作る）

APP01・APP02（どちらも同じ）：

```
realm join --computer-ou="OU=LinuxServers,DC=minato,DC=local" -U Administrator minato.local      # パスワード P@ssw0rd
```

確認：

```
APP01# realm list
APP01# systemctl is-active sssd
APP01# id tanaka@minato.local
DC01# Get-ADComputer -Filter * -SearchBase 'OU=LinuxServers,DC=minato,DC=local' | Select-Object Name
DC01# Resolve-DnsName app02.minato.local
```

4. ログインできるのは Linux-Admins と Linux-Users だけ（realm permit）

APP01・APP02（どちらも同じ）：

```
realm deny --all
realm permit -g linux-admins@minato.local linux-users@minato.local
```

確認：

```
APP01# realm list
```

5. Linux-Admins は sudo できる

APP01・APP02（どちらも同じ）：

```
echo '%linux-admins@minato.local ALL=(ALL) ALL' > /etc/sudoers.d/ad-admins
chmod 440 /etc/sudoers.d/ad-admins
visudo -c
```

確認：

```
APP01# visudo -c
```

6. OPS01 から AD のユーザーで ssh（ホームは自動で作られる）

確認：

```
OPS01# ssh tanaka@minato.local@app01      # yes → Mk#Pass2026
tanaka@app01$ pwd
tanaka@app01$ sudo whoami      # パスワード Mk#Pass2026
tanaka@app01$ exit
OPS01# ssh suzuki@minato.local@app02      # yes → Mk#Pass2026
suzuki@app02$ sudo whoami      # パスワード Mk#Pass2026
suzuki@app02$ exit
OPS01# ssh sato@minato.local@app01      # Mk#Pass2026
```

考え方：realm join は、コンピューターアカウントの作成（adcli）・keytab・sssd.conf・PAM と NSS の設定（authselect）をまとめてやります。ログインの許可（realm permit）は sssd の access_provider = simple、sudo は sudoers の %グループ@ドメイン で決まります。

<!--SEC a123-->
## 解答例 お題 123 運用の仕組み（sysstat・logrotate・journald・容量監視）

1. sysstat：10 分ごとに性能を記録する（sar）

APP01：

```
dnf install -y sysstat
systemctl enable --now sysstat
```

確認：

```
APP01# systemctl list-timers
APP01# sar -u 1 2
```

2. /var/log/minato/*.log を毎日ローテート（14 日分・圧縮・copytruncate）

APP01：

```
cat > /etc/logrotate.d/minato <<'EOF'
/var/log/minato/*.log {
    daily
    rotate 14
    missingok
    notifempty
    compress
    delaycompress
    dateext
    copytruncate
    su minato minato
}
EOF
logrotate -d /etc/logrotate.d/minato
```

確認：

```
APP01# logrotate -vf /etc/logrotate.d/minato
APP01# ls -lh /var/log/minato
APP01# systemctl is-active minato-app
```

3. journald を永続化（上限 500M）

APP01：

```
mkdir -p /etc/systemd/journald.conf.d
printf '[Journal]\nStorage=persistent\nSystemMaxUse=500M\n' > /etc/systemd/journald.conf.d/persistent.conf
systemctl restart systemd-journald
```

確認：

```
APP01# reboot
APP01# journalctl --list-boots
APP01# journalctl --disk-usage
APP01# systemctl is-active minato-app
```

4. 容量の監視：使用率 80% 以上で syslog に警告（スクリプト＋systemd のタイマー 10 分ごと）

APP01：

```
cat > /usr/local/bin/check_disk.sh <<'EOF'
#!/bin/bash
# 使用率がしきい値以上のファイルシステムを syslog に警告する
THRESHOLD=80
df -P -x tmpfs -x devtmpfs | awk 'NR>1 {sub("%","",$5); print $5, $6}' | while read use mp; do
  if [ "$use" -ge "$THRESHOLD" ]; then
    logger -p user.warning -t diskcheck "WARNING: ${mp} is ${use}% used"
  fi
done
EOF
chmod +x /usr/local/bin/check_disk.sh
cat > /etc/systemd/system/check-disk.service <<'EOF'
[Unit]
Description=Disk usage check

[Service]
Type=oneshot
ExecStart=/usr/local/bin/check_disk.sh
EOF
cat > /etc/systemd/system/check-disk.timer <<'EOF'
[Unit]
Description=Run disk usage check every 10 minutes

[Timer]
OnCalendar=*:0/10
Persistent=true

[Install]
WantedBy=timers.target
EOF
systemctl daemon-reload
systemctl enable --now check-disk.timer
```

確認：

```
APP01# systemctl list-timers
APP01# systemctl start check-disk.service
APP01# journalctl -t diskcheck
```

5. /data を埋めて警告が出ることを確かめる（確かめたら消す）

確認：

```
APP01# fallocate -l 8.5G /data/fill.img
APP01# df -h /data
APP01# systemctl start check-disk.service
APP01# journalctl -t diskcheck
APP01# rm -f /data/fill.img
APP01# df -h /data
```

考え方：copytruncate は「コピーしてから元を 0 バイトに」なので、ログを開き直せないアプリにも使えます（切り詰める瞬間のログは少し失われることがある）。容量監視のスクリプトは、サービス（oneshot）とタイマーに分けると、手で systemctl start して試せます。

<!--SEC a124-->
## 解答例 お題 124 パッチ適用（社内リポジトリと WSUS）

1. REPO01：社内リポジトリ（reposync で取り込み、httpd で公開）

REPO01：

```
dnf install -y httpd
dnf reposync --repoid=baseos --repoid=appstream --newest-only --download-metadata -p /var/www/html/repos
systemctl enable --now httpd
firewall-cmd --permanent --add-service=http
firewall-cmd --reload
```

確認：

```
REPO01# du -sh /var/www/html/repos/*
REPO01# curl -s -o /dev/null -w '%{http_code}\n' http://localhost/repos/baseos/repodata/repomd.xml
```

2. APP01・APP02・DB01 を社内リポジトリに向ける（公開リポジトリは無効に）

APP01・APP02・DB01（すべて同じ）：

```
cat > /etc/yum.repos.d/internal.repo <<'EOF'
[internal-baseos]
name=Internal Rocky Linux 9 - BaseOS
baseurl=http://repo01.minato.local/repos/baseos/
enabled=1
gpgcheck=1
gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-Rocky-9

[internal-appstream]
name=Internal Rocky Linux 9 - AppStream
baseurl=http://repo01.minato.local/repos/appstream/
enabled=1
gpgcheck=1
gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-Rocky-9
EOF
dnf config-manager --set-disabled baseos appstream extras
dnf clean all
dnf repolist
```

確認：

```
APP01# dnf repolist
APP01# dnf updateinfo
```

3. APP01 で先に試す（セキュリティ更新とカーネル、再起動）

APP01：

```
dnf check-update --security
dnf upgrade --security -y
dnf needs-restarting -r
reboot
```

確認：

```
APP01# uname -r
APP01# dnf needs-restarting -r
APP01# dnf history
```

4. DB01 の MariaDB は版を固定（versionlock）してから更新、APP02 も更新

DB01：

```
dnf install -y python3-dnf-plugin-versionlock
dnf versionlock add mariadb-server mariadb
dnf upgrade -y
```

APP02：

```
dnf upgrade -y
dnf needs-restarting -r
reboot
```

確認：

```
DB01# dnf versionlock list
DB01# rpm -q mariadb-server
APP02# rpm -q httpd
APP02# uname -r
```

5. WSUS01：WSUS（D:\WSUS）を入れて同期し、グループ Pilot・Production を作る

WSUS01：

```
Install-WindowsFeature -Name UpdateServices -IncludeManagementTools
& "C:\Program Files\Update Services\Tools\wsusutil.exe" postinstall CONTENT_DIR=D:\WSUS
$wsus = Get-WsusServer
Set-WsusServerSynchronization -SyncFromMU
Get-WsusProduct | Where-Object { $_.Product.Title -in ('Windows 11','Microsoft Server Operating System-21H2') } | Set-WsusProduct
Get-WsusClassification | Where-Object { $_.Classification.Title -in ('Critical Updates','Security Updates','Definition Updates') } | Set-WsusClassification
$wsus.GetSubscription().StartSynchronization()
$wsus.CreateComputerTargetGroup('Pilot')
$wsus.CreateComputerTargetGroup('Production')
$c = $wsus.GetConfiguration(); $c.TargetingMode = 'Client'; $c.Save()
```

確認：

```
WSUS01# $wsus = Get-WsusServer
WSUS01# $wsus.GetSubscription().GetLastSynchronizationInfo()
WSUS01# $wsus.GetConfiguration().TargetingMode
```

6. DC01：GPO で PC を WSUS へ（OU=Pilot → Pilot、OU=Production → Production）

DC01：

```
New-GPO -Name WSUS-Pilot | New-GPLink -Target 'OU=Pilot,OU=PCs,DC=minato,DC=local'
Set-GPRegistryValue -Name WSUS-Pilot -Key 'HKLM\Software\Policies\Microsoft\Windows\WindowsUpdate' -ValueName WUServer -Type String -Value 'http://wsus01.minato.local:8530'
Set-GPRegistryValue -Name WSUS-Pilot -Key 'HKLM\Software\Policies\Microsoft\Windows\WindowsUpdate' -ValueName WUStatusServer -Type String -Value 'http://wsus01.minato.local:8530'
Set-GPRegistryValue -Name WSUS-Pilot -Key 'HKLM\Software\Policies\Microsoft\Windows\WindowsUpdate' -ValueName TargetGroupEnabled -Type DWord -Value 1
Set-GPRegistryValue -Name WSUS-Pilot -Key 'HKLM\Software\Policies\Microsoft\Windows\WindowsUpdate' -ValueName TargetGroup -Type String -Value 'Pilot'
Set-GPRegistryValue -Name WSUS-Pilot -Key 'HKLM\Software\Policies\Microsoft\Windows\WindowsUpdate\AU' -ValueName UseWUServer -Type DWord -Value 1
Set-GPRegistryValue -Name WSUS-Pilot -Key 'HKLM\Software\Policies\Microsoft\Windows\WindowsUpdate\AU' -ValueName AUOptions -Type DWord -Value 4
New-GPO -Name WSUS-Production | New-GPLink -Target 'OU=Production,OU=PCs,DC=minato,DC=local'
Set-GPRegistryValue -Name WSUS-Production -Key 'HKLM\Software\Policies\Microsoft\Windows\WindowsUpdate' -ValueName WUServer -Type String -Value 'http://wsus01.minato.local:8530'
Set-GPRegistryValue -Name WSUS-Production -Key 'HKLM\Software\Policies\Microsoft\Windows\WindowsUpdate' -ValueName WUStatusServer -Type String -Value 'http://wsus01.minato.local:8530'
Set-GPRegistryValue -Name WSUS-Production -Key 'HKLM\Software\Policies\Microsoft\Windows\WindowsUpdate' -ValueName TargetGroupEnabled -Type DWord -Value 1
Set-GPRegistryValue -Name WSUS-Production -Key 'HKLM\Software\Policies\Microsoft\Windows\WindowsUpdate' -ValueName TargetGroup -Type String -Value 'Production'
Set-GPRegistryValue -Name WSUS-Production -Key 'HKLM\Software\Policies\Microsoft\Windows\WindowsUpdate\AU' -ValueName UseWUServer -Type DWord -Value 1
Set-GPRegistryValue -Name WSUS-Production -Key 'HKLM\Software\Policies\Microsoft\Windows\WindowsUpdate\AU' -ValueName AUOptions -Type DWord -Value 4
```

PC01・PC02（どちらも同じ）：

```
gpupdate /force
UsoClient StartScan
```

確認：

```
PC01# reg query HKLM\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate
WSUS01# Get-WsusComputer -ComputerTargetGroups Pilot | Select-Object FullDomainName
WSUS01# Get-WsusComputer -ComputerTargetGroups Production | Select-Object FullDomainName
```

7. Pilot にセキュリティ更新を承認 → PC01 で更新・再起動

WSUS01：

```
Get-WsusUpdate -Classification Security -Approval Unapproved | Where-Object { $_.Update.Title -like '*Windows 11*' } | Approve-WsusUpdate -Action Install -TargetGroupName Pilot
```

PC01：

```
UsoClient StartScan
UsoClient StartInstall
Restart-Computer
```

確認：

```
PC01# Get-HotFix
PC02# UsoClient StartScan
PC02# Get-HotFix
```

考え方：社内リポジトリは「インターネットに出られる 1 台が取り込み、ほかはそこを見る」形です。dnf の公開リポジトリを無効にしないと、届かないミラーを待って失敗します。WSUS もクライアント側ターゲットなら、どのグループに入るかを GPO の TargetGroup で決めます。

<!--SEC a125-->
## 解答例 お題 125 IIS と AD CS（社内 CA の証明書で HTTPS）

1. CA01：エンタープライズのルート CA MINATO-CA と Web 登録（ドメインの Administrator で）

CA01：

```
logon MINATO\Administrator      # パスワード P@ssw0rd
```

CA01：

```
Install-WindowsFeature -Name ADCS-Cert-Authority,ADCS-Web-Enrollment -IncludeManagementTools
Install-AdcsCertificationAuthority -CAType EnterpriseRootCA -CACommonName MINATO-CA -KeyLength 2048 -HashAlgorithmName SHA256 -ValidityPeriod Years -ValidityPeriodUnits 10 -Force
Install-AdcsWebEnrollment -Force
```

確認：

```
CA01# certutil -CAInfo
CA01# Get-CATemplate
```

2. WEB01：IIS とサイト intranet（www.minato.local）、DNS に www を登録

DC01：

```
Add-DnsServerResourceRecordCName -ZoneName minato.local -Name www -HostNameAlias web01.minato.local
```

WEB01：

```
Install-WindowsFeature -Name Web-Server,Web-Windows-Auth -IncludeManagementTools
New-Website -Name intranet -PhysicalPath C:\Sites\intranet -Port 80 -HostHeader www.minato.local
```

確認：

```
WEB01# Get-Website
LNX01# curl -s http://www.minato.local/
```

3. WebServer テンプレートで証明書を取って HTTPS に（WEB01 に登録の権限）

DC01：

```
dsacls "CN=WebServer,CN=Certificate Templates,CN=Public Key Services,CN=Services,CN=Configuration,DC=minato,DC=local" /G "MINATO\WEB01$:CA;Enroll"
```

WEB01：

```
$r = Get-Certificate -Template WebServer -DnsName www.minato.local,web01.minato.local -SubjectName CN=www.minato.local -CertStoreLocation Cert:\LocalMachine\My
$r.Status
$t = $r.Certificate.Thumbprint
New-WebBinding -Name intranet -Protocol https -Port 443 -HostHeader www.minato.local -SslFlags 1
(Get-WebBinding -Name intranet -Protocol https).AddSslCertificate($t, 'My')
```

確認：

```
WEB01# Get-ChildItem Cert:\LocalMachine\My
WEB01# Get-WebBinding -Name intranet
```

4. 匿名をやめて Windows 認証

WEB01：

```
Set-WebConfigurationProperty -Filter /system.webServer/security/authentication/anonymousAuthentication -Name enabled -Value false -PSPath IIS:\ -Location intranet
Set-WebConfigurationProperty -Filter /system.webServer/security/authentication/windowsAuthentication -Name enabled -Value true -PSPath IIS:\ -Location intranet
```

確認：

```
WEB01# Get-WebConfigurationProperty -Filter /system.webServer/security/authentication/windowsAuthentication -Name enabled -PSPath IIS:\ -Location intranet
```

5. PC01：GPO で CA を信頼（gpupdate）→ 社員で https を開ける

PC01：

```
gpupdate /force
```

PC01：

```
logon MINATO\tanaka      # パスワード Mk#Pass2026
```

確認：

```
PC01# Get-ChildItem Cert:\LocalMachine\Root
PC01# (Invoke-WebRequest -Uri https://www.minato.local/ -UseBasicParsing -UseDefaultCredentials).StatusCode
```

6. LNX01：CA 証明書を入れて curl で開ける

LNX01：

```
curl -s -o /etc/pki/ca-trust/source/anchors/minato-ca.crt http://ca01.minato.local/CertEnroll/ca01.minato.local_MINATO-CA.crt
update-ca-trust
```

確認：

```
LNX01# trust list | grep -i minato
LNX01# curl -s -o /dev/null -w '%{http_code}\n' https://www.minato.local/
LNX01# curl --ntlm -u 'MINATO\tanaka:Mk#Pass2026' https://www.minato.local/
```

考え方：エンタープライズ CA は AD に自分を登録し、ドメインのコンピューターは GPO（自動登録の仕組み）でその CA を「信頼されたルート」に入れます。ドメインの外の Linux には自分で入れます。https のバインドは「IP:ポート:ホスト名」と証明書の組で、証明書を付けないと TLS が始まりません。

<!--SEC a126-->
## 解答例 お題 126 Windows フェイルオーバークラスタ（iSCSI の共有ディスク）

1. STOR01：iSCSI ターゲット（Witness 1 GB・Data 100 GB、NODE01・NODE02 だけ）

STOR01：

```
Install-WindowsFeature -Name FS-iSCSITarget-Server -IncludeManagementTools
New-Item -ItemType Directory -Path D:\iSCSI
New-IscsiVirtualDisk -Path D:\iSCSI\Witness.vhdx -SizeBytes 1GB
New-IscsiVirtualDisk -Path D:\iSCSI\Data.vhdx -SizeBytes 100GB
New-IscsiServerTarget -TargetName CLUSTER -InitiatorIds "IQN:iqn.1991-05.com.microsoft:node01.minato.local","IQN:iqn.1991-05.com.microsoft:node02.minato.local"
Add-IscsiVirtualDiskTargetMapping -TargetName CLUSTER -Path D:\iSCSI\Witness.vhdx
Add-IscsiVirtualDiskTargetMapping -TargetName CLUSTER -Path D:\iSCSI\Data.vhdx
```

確認：

```
STOR01# Get-IscsiServerTarget
```

2. NODE01・NODE02：iSCSI イニシエーターで接続（再起動後も）、クラスターの機能を入れる

NODE01・NODE02（どちらも同じ）：

```
Start-Service MSiSCSI
Set-Service MSiSCSI -StartupType Automatic
New-IscsiTargetPortal -TargetPortalAddress 10.126.10.20
Connect-IscsiTarget -NodeAddress iqn.1991-05.com.microsoft:stor01-cluster-target -IsPersistent $true
Install-WindowsFeature -Name Failover-Clustering -IncludeManagementTools
```

確認：

```
NODE02# Get-IscsiSession | Select-Object TargetNodeAddress,IsPersistent
NODE02# Get-Disk
STOR01# (Get-IscsiServerTarget -TargetName CLUSTER).Status
```

3. NODE01：2 つのディスクを初期化・フォーマット

NODE01：

```
Set-Disk -Number 1 -IsOffline $false
Initialize-Disk -Number 1 -PartitionStyle GPT
New-Partition -DiskNumber 1 -UseMaximumSize -DriveLetter Q
Format-Volume -DriveLetter Q -FileSystem NTFS -NewFileSystemLabel Witness -Confirm:$false
Set-Disk -Number 2 -IsOffline $false
Initialize-Disk -Number 2 -PartitionStyle GPT
New-Partition -DiskNumber 2 -UseMaximumSize -DriveLetter E
Format-Volume -DriveLetter E -FileSystem NTFS -NewFileSystemLabel Data -Confirm:$false
```

確認：

```
NODE01# Get-Volume
```

4. 検証してクラスター MINATO-CL（10.126.10.50）を作る（ドメインの Administrator で）

NODE01：

```
logon MINATO\Administrator      # パスワード P@ssw0rd
```

NODE01：

```
Test-Cluster -Node NODE01,NODE02
New-Cluster -Name MINATO-CL -Node NODE01,NODE02 -StaticAddress 10.126.10.50
```

確認：

```
NODE01# Get-ClusterNode
NODE01# Get-ClusterQuorum
NODE01# Get-ClusterResource
DC01# Resolve-DnsName minato-cl.minato.local
```

5. ファイルサーバー FS-CL（10.126.10.51）と共有 Data（Domain Users は変更）

NODE01：

```
Add-ClusterFileServerRole -Name FS-CL -Storage "Cluster Disk 2" -StaticAddress 10.126.10.51
New-Item -ItemType Directory -Path E:\Shares\Data
New-SmbShare -Name Data -Path E:\Shares\Data -ScopeName FS-CL -FullAccess "MINATO\Domain Admins" -ChangeAccess "MINATO\Domain Users"
icacls E:\Shares\Data /grant "MINATO\Domain Users:(OI)(CI)M"
```

確認：

```
NODE01# Get-ClusterGroup
NODE01# Get-SmbShare -Name Data
```

6. PC01 から \\FS-CL\Data を使い、切り替えても使えることを確かめる

PC01：

```
logon MINATO\tanaka      # パスワード Mk#Pass2026
```

確認：

```
PC01# Set-Content -Path \\FS-CL\Data\report.txt -Value 'Q3 report'
PC01# Get-ChildItem \\FS-CL\Data
NODE01# Move-ClusterGroup -Name FS-CL -Node NODE02
PC01# Get-Content \\FS-CL\Data\report.txt
# ── NODE02 の電源を切る（GUI の電源ボタン）
NODE01# Get-ClusterNode
NODE01# Get-ClusterGroup
PC01# Get-Content \\FS-CL\Data\report.txt
# ── NODE02 の電源を入れる
NODE01# Get-ClusterNode
```

考え方：共有ディスクは 2 台のどちらからも見えますが、使う（オンラインにする）のは役割を持っているノードだけです。2 ノードではディスク監視が 3 つめの票になり、どちらか 1 台が急に落ちてもクォーラムを保てます。

<!--SEC a127-->
## 解答例 お題 127 メールとプロキシ（Postfix・Squid）

1. PROXY01：Squid（3128/tcp、社内の 2 セグメントだけ、.games.example は禁止）

PROXY01：

```
dnf install -y squid
sed -i '/^acl localnet src/d' /etc/squid/squid.conf
sed -i 's|^acl SSL_ports port 443|acl localnet src 10.127.10.0/24\nacl localnet src 10.127.20.0/24\nacl blocked dstdomain .games.example\nacl SSL_ports port 443|' /etc/squid/squid.conf
sed -i 's|^http_access allow localnet|http_access deny blocked\nhttp_access allow localnet|' /etc/squid/squid.conf
squid -k parse
systemctl enable --now squid
firewall-cmd --permanent --add-service=squid
firewall-cmd --reload
```

確認：

```
PROXY01# grep -E '^(acl localnet|acl blocked|http_access)' /etc/squid/squid.conf
PROXY01# ss -lntp | grep 3128
```

2. PC01：プロキシ経由で Web を見る

確認：

```
PC01# (Invoke-WebRequest -Uri http://www.example.com/ -UseBasicParsing -Proxy http://proxy01.minato.local:3128).StatusCode
PC01# Invoke-WebRequest -Uri http://www.games.example/ -UseBasicParsing -Proxy http://proxy01.minato.local:3128
PROXY01# tail -n 2 /var/log/squid/access.log
```

3. MAIL01・APP01：dnf もプロキシ経由にして Postfix を入れる

MAIL01・APP01（どちらも同じ）：

```
echo 'proxy=http://proxy01.minato.local:3128' >> /etc/dnf/dnf.conf
dnf install -y postfix s-nail
```

確認：

```
PROXY01# grep -c 'CONNECT mirrors.rockylinux.org:443' /var/log/squid/access.log
```

4. MAIL01：Postfix（minato.local あて、Maildir、admin → ops1、社内のサーバーだけ中継）

MAIL01：

```
postconf -e 'myhostname = mail01.minato.local'
postconf -e 'mydomain = minato.local'
postconf -e 'myorigin = $mydomain'
postconf -e 'inet_interfaces = all'
postconf -e 'mydestination = $myhostname, localhost.$mydomain, localhost, $mydomain'
postconf -e 'mynetworks = 127.0.0.0/8, 10.127.10.0/24'
postconf -e 'home_mailbox = Maildir/'
echo 'admin:  ops1' >> /etc/aliases
newaliases
postfix check
systemctl enable --now postfix
firewall-cmd --permanent --add-service=smtp
firewall-cmd --reload
```

確認：

```
MAIL01# postconf -n
MAIL01# postalias -q admin hash:/etc/aliases
MAIL01# ss -lntp | grep ':25 '
```

5. APP01：MAIL01 へ送るだけ（null client）

APP01：

```
postconf -e 'relayhost = [mail01.minato.local]'
postconf -e 'inet_interfaces = loopback-only'
postconf -e 'mydestination ='
postconf -e 'myorigin = $mydomain'
systemctl enable --now postfix
```

確認：

```
APP01# echo 'disk usage 85%' | mail -s 'APP01 alert' admin@minato.local
APP01# grep status=sent /var/log/maillog | tail -n 1
MAIL01# cat /home/ops1/Maildir/new/*
```

6. 取引先（example.net）へも届く。PC01 からの外向きの中継は断られる

確認：

```
APP01# echo 'hello partner' | mail -s 'Order 123' partner@example.net
MAIL01# grep 'partner@example.net' /var/log/maillog | tail -1
EXT01# grep Subject /var/spool/mail/partner
PC01# Send-MailMessage -SmtpServer mail01.minato.local -From pc01@minato.local -To partner@example.net -Subject 'relay?' -Body 'test'
```

考え方：Postfix は mydestination に入っているドメインを「自分あて」として配り、それ以外は中継します。中継してよい相手が mynetworks です。APP01 のような null client は、自分では何も受け取らず relayhost に渡すだけにします。

<!--SEC a128-->
## 解答例 お題 128 Pacemaker の HA クラスター

1. 両ノード：HighAvailability リポジトリ、pcs・pacemaker・httpd、firewalld、hacluster のパスワード

NODE1・NODE2（どちらも同じ）：

```
dnf config-manager --set-enabled highavailability
dnf install -y pcs pacemaker fence-agents-all httpd
echo 'hacluster:Ha#Pass2026' | chpasswd
systemctl enable --now pcsd
firewall-cmd --permanent --add-service=high-availability --add-service=http
firewall-cmd --reload
```

確認：

```
NODE2# ss -lntp | grep 2224
```

2. NODE1：pcs host auth → cluster setup（webcluster）

NODE1：

```
pcs host auth node1.minato.local node2.minato.local -u hacluster -p 'Ha#Pass2026'
pcs cluster setup webcluster node1.minato.local node2.minato.local --start --enable
```

確認：

```
NODE1# pcs status
NODE2# pcs quorum status | grep -E 'Quorate|Flags'
```

3. STONITH（演習では無効にする）

NODE1：

```
pcs property set stonith-enabled=false
```

確認：

```
NODE1# pcs property
```

4. 両ノード：Apache の server-status（ローカルからだけ）

NODE1・NODE2（どちらも同じ）：

```
cat > /etc/httpd/conf.d/status.conf <<'EOF'
<Location /server-status>
    SetHandler server-status
    Require local
</Location>
EOF
```

5. webgroup = VIP（10.128.10.100）＋ WEB

NODE1：

```
pcs resource create VIP ocf:heartbeat:IPaddr2 ip=10.128.10.100 cidr_netmask=24 op monitor interval=30s --group webgroup
pcs resource create WEB ocf:heartbeat:apache configfile=/etc/httpd/conf/httpd.conf statusurl="http://127.0.0.1/server-status" op monitor interval=1min --group webgroup
```

確認：

```
NODE1# pcs status resources
NODE1# ip -4 a show eth0 | grep inet
```

6. CL01 から www.minato.local。standby・move・ノードの停止で切り替わる

確認：

```
CL01# curl -s http://www.minato.local/
NODE1# pcs node standby node1.minato.local
CL01# curl -s http://www.minato.local/
NODE1# pcs node unstandby node1.minato.local
NODE1# pcs resource move webgroup node1.minato.local
NODE1# pcs constraint
# ── NODE1 の電源を切る
CL01# curl -s http://www.minato.local/
# ── NODE1 の電源を入れる
NODE1# pcs status nodes
NODE1# pcs resource move webgroup node1.minato.local
NODE1# pcs status resources
```

考え方：Pacemaker はリソース（VIP・apache）を「どこで動かすか」を、ノードの状態・制約・stickiness・失敗の記録から決めます。httpd を systemctl で有効にすると、Pacemaker の知らないところで両方のノードで動いてしまうので、Pacemaker に任せます。

<!--SEC a129-->
## 解答例 お題 129 Java の 3 層（Apache → Tomcat → PostgreSQL）

1. DB01：PostgreSQL（appdb・ユーザー app、APP01 からだけパスワードで接続）

DB01：

```
dnf install -y postgresql-server
postgresql-setup --initdb
sed -i "s/^#listen_addresses = 'localhost'/listen_addresses = '*'/" /var/lib/pgsql/data/postgresql.conf
sed -i "s/^#password_encryption = md5/password_encryption = scram-sha-256/" /var/lib/pgsql/data/postgresql.conf
echo 'host    appdb           app             10.129.20.21/32         scram-sha-256' >> /var/lib/pgsql/data/pg_hba.conf
systemctl enable --now postgresql
sudo -u postgres psql -c "CREATE USER app WITH PASSWORD 'App#Db2026';"
sudo -u postgres psql -c 'CREATE DATABASE appdb OWNER app;'
firewall-cmd --permanent --add-service=postgresql
firewall-cmd --reload
```

確認：

```
DB01# ss -lntp | grep 5432
DB01# sudo -u postgres psql -l
```

2. APP01：schema.sql で表を作る（psql）

APP01：

```
dnf install -y postgresql
psql -h db01.minato.local -U app -d appdb -f /root/schema.sql      # パスワード App#Db2026
```

確認：

```
APP01# PGPASSWORD='App#Db2026' psql -h db01.minato.local -U app -d appdb -c 'SELECT * FROM orders ORDER BY id;'
```

3. APP01：Tomcat に minato-order.war、/etc/minato/app.properties（tomcat だけ読める）

APP01：

```
dnf install -y tomcat
mkdir -p /etc/minato
sed -e 's/DB_HOST/db01.minato.local/' -e 's/DB_NAME/appdb/' -e 's/DB_USER/app/' -e 's/DB_PASSWORD/App#Db2026/' /root/app.properties.sample > /etc/minato/app.properties
chown root:tomcat /etc/minato/app.properties
chmod 640 /etc/minato/app.properties
cp /root/minato-order.war /var/lib/tomcat/webapps/
systemctl enable --now tomcat
firewall-cmd --permanent --add-port=8080/tcp
firewall-cmd --reload
```

確認：

```
APP01# ls -l /etc/minato/app.properties
APP01# curl -s http://localhost:8080/minato-order/health
```

4. WEB01：Apache で /order/ を Tomcat へ（SELinux の httpd_can_network_connect）

WEB01：

```
dnf install -y httpd
cat > /etc/httpd/conf.d/order.conf <<'EOF'
ProxyPass        /order/ http://app01.minato.local:8080/minato-order/
ProxyPassReverse /order/ http://app01.minato.local:8080/minato-order/
EOF
httpd -t
setsebool -P httpd_can_network_connect 1
systemctl enable --now httpd
firewall-cmd --permanent --add-service=http
firewall-cmd --reload
```

確認：

```
WEB01# curl -s http://localhost/order/
```

5. CL01 から http://www.minato.local/order/ で一覧と追加（POST）

確認：

```
CL01# curl -s http://www.minato.local/order/
CL01# curl -s -X POST 'http://www.minato.local/order/orders?item=pen&qty=3'
CL01# curl -s http://www.minato.local/order/orders
DB01# sudo -u postgres psql -d appdb -c 'SELECT count(*) FROM orders;'
```

考え方：層ごとに「誰から受け付けるか」を絞ります。DB01 は APP01 だけ（pg_hba.conf）、APP01 の 8080 は WEB01 から、WEB01 は利用者から。パスワードはアプリの設定ファイルに置き、そのファイルを読めるのは Tomcat を動かす tomcat ユーザーだけにします。

<!--SEC a130-->
## 解答例 お題 130〜138 障害対応（サーバー編 3）

| 件 | 原因 | 直し方 |
| --- | --- | --- |
| 130-1 | FS01 の /etc/exports で /srv/nfs/web を 10.121.10.21（WEB01）だけにして exportfs -r した。再起動した WEB02 は /var/www/html をマウントできず（access denied by server）、ローカルの空のディレクトリを httpd が見ていた | exports を 10.121.10.0/24 に戻して exportfs -r → WEB02 で mount -a → curl |
| 130-2 | /srv/samba/sales を 2750 にした。smb.conf は writable でも、グループ sales に書き込みの権限が無い | chmod 2770 /srv/samba/sales（他の部署から見えないのは 2770 の「その他 0」で足りている） |
| 131-1 | sssd.conf を 644 にした。sssd は 600 でないと起動しない（journalctl に permissions check failed）ので、AD のユーザーが見えない | chmod 600 /etc/sssd/sssd.conf → systemctl restart sssd → id tanaka@minato.local |
| 131-2 | sssd.conf の simple_allow_groups から linux-users@minato.local が消えた（/var/log/secure に pam_sss の Access denied） | realm permit -g linux-users@minato.local（または sssd.conf の行を直して systemctl restart sssd） |
| 132-1 | minato-app が開いたままの app.log（12 GB）を rm した。名前は消えても、java が閉じるまで場所は空かない（lsof +L1 に (deleted)） | systemctl restart minato-app（再起動できないときは : > /proc/＜PID＞/fd/＜番号＞ で空にする）。以後は logrotate に任せる |
| 132-2 | バックアップを圧縮する pigz -9 -p 2 が 3 時間以上 2 つの CPU を使い続けている（top の %CPU 約 190、sar -u の %user がその時刻から高い） | kill ＜PID＞。夜間に nice -n 19 で流すか、cron で時間を決める |
| 132-3 | /etc/logrotate.d/minato を 666 にした。logrotate はグループやほかの人が書ける設定を「Ignoring minato because it is writable by group or others」で読まない | chmod 644 /etc/logrotate.d/minato → logrotate -v /etc/logrotate.conf（または次の日の logrotate.service を待つ） |
| 133-1 | REPO01 の firewalld から http を外した（curl -I が rc=7、No route to host） | firewall-cmd --permanent --add-service=http → firewall-cmd --reload → APP02 で dnf check-update |
| 133-2 | GPO WSUS-Pilot の TargetGroup を Pilots（WSUS に無い名前）にした。PC01 は Unassigned Computers に入る | Set-GPRegistryValue … -ValueName TargetGroup -Value 'Pilot' → PC01 で gpupdate /force → UsoClient StartScan |
| 134-1 | https のバインドを作り直し、証明書を付けていない（LNX01 の curl が rc=35） | `$t = (Get-ChildItem Cert:\LocalMachine\My \| Where-Object { $_.Subject -eq 'CN=www.minato.local' }).Thumbprint` → `(Get-WebBinding -Name intranet -Protocol https).AddSslCertificate($t, 'My')` |
| 134-2 | サイト intranet を止めたまま（Stopped）。ホスト名のないバインドを持つ Default Web Site が、www.minato.local あての http を拾っている | Start-Website -Name intranet |
| 135-1 | クォーラムを監視なし（NodeMajority）にした。2 ノードでは票は 1 台（NODE01）だけが持つので、NODE01 が急に落ちるとクォーラムを失う（イベント 1177） | NODE01 の電源を入れてクラスターを動かす → Set-ClusterQuorum -DiskWitness "Cluster Disk 1" |
| 135-2 | NODE02 の iSCSI を -IsPersistent なしでつなぎ直し、再起動で接続が消えた。NODE02 から Data のディスクが見えないので役割を移せない（イベント 1069） | NODE02 で `Connect-IscsiTarget -NodeAddress iqn.1991-05.com.microsoft:stor01-cluster-target -IsPersistent $true` → Move-ClusterGroup |
| 136-1 | MAIL01 の mynetworks を 127.0.0.0/8, 10.127.20.0/24 にした。APP01 からの社外あてが Relay access denied（454）で、APP01 のキューに残っている。しかも PC からの中継が許されてしまった | postconf -e 'mynetworks = 127.0.0.0/8, 10.127.10.0/24' → postfix reload → APP01 で postqueue -f |
| 136-2 | PROXY01 の DNS を、まだ動いていない 10.127.10.54 にした。名前を引くのはプロキシなので ERR_DNS_FAIL | nmcli con mod eth0 ipv4.dns 10.127.10.53 → nmcli con up eth0 → squid -k reconfigure |
| 137-1 | 先月の pcs resource ban webgroup node2.minato.local の制約（cli-ban-webgroup-on-node2.minato.local）が残っていて、NODE2 で動けない | pcs resource clear webgroup（ban・move のあとは pcs constraint で確かめる） |
| 137-2 | NODE2 の /etc/httpd/conf.d/status.conf を消した。NODE2 の apache の監視が「Failed to access httpd status page.」で失敗する | NODE2 に status.conf を戻す → pcs resource cleanup WEB → もう一度 standby で確かめる |
| 138-1 | app.properties を root:root 600 にした。Tomcat は tomcat ユーザーで動くので読めない | chown root:tomcat /etc/minato/app.properties → chmod 640 |
| 138-2 | DB のパスワードを App#Db2027 に変えたが、app.properties は App#Db2026 のまま | app.properties の db.password を App#Db2027 に → systemctl restart tomcat（パスワードの変更は、アプリの設定と同時に） |
| 138-3 | WEB01 の httpd_can_network_connect を off にした。httpd から 8080 への接続を SELinux が止める（audit.log に name_connect の denied） | setsebool -P httpd_can_network_connect 1 |
