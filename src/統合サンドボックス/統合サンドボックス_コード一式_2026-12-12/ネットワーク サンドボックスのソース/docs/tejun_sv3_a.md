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
