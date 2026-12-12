"""お題 121〜129 の解答例（サンドボックスで実際に通る手順）。

ANS[番号] = {"tpl": テンプレート id, "title": 題, "secs": [節, ...]}
節 = {"t": 見出し（お題のメモの ①② と同じ）, "do": [D(...)], "check": [C(...) / J(...)]}
  D(機器, [コマンド], ans=[対話の答え])            … 設定
  C(機器, [コマンド], expect=[出力に含まれる文字列], ans=[...], fresh=False)  … 確認
  J(JavaScript, 説明)                               … 電源の操作など（確認のため）

run_answers.py がこの順に流し、確認がすべて通ったら完成形のスナップショット（障害対応のお題の土台）・
構成図用のトポロジー・パラシ用の値を書き出す。お題集の解答例もここから作る。
"""


def D(dev, cmds, ans=None, note=None):
    return {"k": "do", "dev": dev, "cmds": cmds, "ans": ans or [], "note": note}


def C(dev, cmds, expect=None, ans=None, fresh=False, note=None):
    return {"k": "check", "dev": dev, "cmds": cmds, "expect": expect or [], "ans": ans or [], "fresh": fresh, "note": note}


def J(js, desc):
    return {"k": "js", "js": js, "desc": desc}


def heredoc(path, lines, q=True):
    return ["cat > %s <<%s" % (path, "'EOF'" if q else "EOF")] + lines + ["EOF"]


ANS = {}

# ---------------------------------------------------------------- 121 NFS・Samba
ANS[121] = {"tpl": "odai121", "title": "Linux のファイル共有 NFS・Samba", "secs": [
    {"t": "① FS01：/dev/vdb を LVM（40 GB）にして /srv にマウント", "do": [
        D("FS01", ["pvcreate /dev/vdb", "vgcreate vgdata /dev/vdb", "lvcreate -L 40G -n lvshare vgdata", "mkfs.xfs /dev/vgdata/lvshare",
                   "echo '/dev/vgdata/lvshare  /srv  xfs  defaults  0 0' >> /etc/fstab", "systemctl daemon-reload", "mount -a"])],
     "check": [C("FS01", ["lsblk", "df -hT /srv"], ["/dev/mapper/vgdata-lvshare xfs", "/srv"])]},
    {"t": "② FS01：NFS で /srv/nfs/web（読み取り専用）と /srv/nfs/backup（all_squash）を出す", "do": [
        D("FS01", ["dnf install -y nfs-utils", "useradd -u 1500 -M -s /sbin/nologin nfsbackup", "mkdir -p /srv/nfs/web /srv/nfs/backup",
                   "chown nfsbackup:nfsbackup /srv/nfs/backup", "echo '<h1>MINATO</h1>' > /srv/nfs/web/index.html"]
          + heredoc("/etc/exports", ["/srv/nfs/web     10.121.10.0/24(ro,sync,root_squash)",
                                     "/srv/nfs/backup  10.121.10.21(rw,sync,all_squash,anonuid=1500,anongid=1500) 10.121.10.22(rw,sync,all_squash,anonuid=1500,anongid=1500)"])
          + ["systemctl enable --now nfs-server", "firewall-cmd --permanent --add-service={nfs,mountd,rpc-bind}", "firewall-cmd --reload"])],
     "check": [C("FS01", ["exportfs -v"], ["/srv/nfs/web", "root_squash", "anonuid=1500"])]},
    {"t": "③ WEB01・WEB02：NFS を fstab でマウントし、httpd でそのまま公開する", "do": [
        D(w, ["dnf install -y nfs-utils httpd", "mkdir -p /backup",
              "echo 'fs01:/srv/nfs/web     /var/www/html  nfs  defaults,_netdev  0 0' >> /etc/fstab",
              "echo 'fs01:/srv/nfs/backup  /backup        nfs  defaults,_netdev  0 0' >> /etc/fstab",
              "systemctl daemon-reload", "mount -a", "setsebool -P httpd_use_nfs on",
              "systemctl enable --now httpd", "firewall-cmd --permanent --add-service=http", "firewall-cmd --reload"]) for w in ("WEB01", "WEB02")],
     "check": [C("WEB01", ["showmount -e fs01", "df -hT | grep nfs", "curl -s http://localhost/", "touch /var/www/html/x"],
                 ["Export list for fs01:", "fs01:/srv/nfs/web", "nfs4", "<h1>MINATO</h1>", "Read-only file system"]),
               C("WEB02", ["curl -s http://localhost/", "echo web02 > /backup/web02.txt", "ls -l /backup"], ["<h1>MINATO</h1>", "1500"]),
               C("FS01", ["ls -l /srv/nfs/backup"], ["nfsbackup nfsbackup", "web02.txt"])]},
    {"t": "④ FS01：Samba で営業部の sales と全員の public を出す", "do": [
        D("FS01", ["dnf install -y samba samba-client policycoreutils-python-utils", "groupadd sales", "useradd -G sales tanaka", "useradd -G sales suzuki", "useradd sato",
                   "mkdir -p /srv/samba/sales /srv/samba/public", "chgrp sales /srv/samba/sales", "chmod 2770 /srv/samba/sales", "echo 'お知らせ' > /srv/samba/public/info.txt"]
          + heredoc("/etc/samba/smb.conf", ["[global]", "\tworkgroup = MINATO", "\tserver string = FS01 Samba", "\tsecurity = user", "\tpassdb backend = tdbsam", "\thosts allow = 127. 10.121.", "",
                                            "[sales]", "\tcomment = 営業部", "\tpath = /srv/samba/sales", "\tvalid users = @sales", "\twritable = yes", "\tcreate mask = 0660", "\tdirectory mask = 2770", "\tforce group = sales", "",
                                            "[public]", "\tcomment = 全員向け", "\tpath = /srv/samba/public", "\tread only = yes"])
          + ["testparm -s", "smbpasswd -a tanaka", "smbpasswd -a suzuki", "smbpasswd -a sato",
             "semanage fcontext -a -t samba_share_t '/srv/samba(/.*)?'", "restorecon -Rv /srv/samba",
             "systemctl enable --now smb", "firewall-cmd --permanent --add-service=samba", "firewall-cmd --reload"],
          ans=["Tanaka#121", "Tanaka#121", "Suzuki#121", "Suzuki#121", "Sato#121", "Sato#121"])],
     "check": [C("FS01", ["pdbedit -L", "ls -Zd /srv/samba/sales"], ["tanaka:", "sato:", "samba_share_t"])]},
    {"t": "⑤ 確認：WEB01 から smbclient、PC01 から net use", "do": [], "check": [
        C("WEB01", ["dnf install -y samba-client", "smbclient -L //fs01 -U tanaka%Tanaka#121", "echo report > /tmp/r.txt",
                    "smbclient //fs01/sales -U tanaka%Tanaka#121 -c 'put /tmp/r.txt r.txt; ls'", "smbclient //fs01/sales -U sato%Sato#121 -c 'ls'",
                    "smbclient //fs01/public -U sato%Sato#121 -c 'get info.txt /tmp/info.txt'", "cat /tmp/info.txt"],
          ["IPC$", "putting file", "NT_STATUS_ACCESS_DENIED", "お知らせ"]),
        C("PC01", ["net use S: \\\\10.121.10.10\\sales /user:tanaka Tanaka#121", "Set-Content S:\\週報.txt -Value '今週の報告'", "Get-ChildItem S:\\", "net use"],
          ["The command completed successfully.", "週報.txt", "r.txt"]),
        C("FS01", ["ls -l /srv/samba/sales"], ["tanaka sales"])]},
]}

# ---------------------------------------------------------------- 122 realm・SSSD
JOIN_PKGS = "dnf install -y realmd sssd oddjob oddjob-mkhomedir adcli samba-common-tools krb5-workstation"
ANS[122] = {"tpl": "odai122", "title": "Linux を Active Directory に参加させる", "secs": [
    {"t": "① APP01・APP02 の DNS を DC01 に向ける", "do": [
        D(a, ["nmcli con mod eth0 ipv4.dns 10.122.10.11", "nmcli con up eth0"]) for a in ("APP01", "APP02")],
     "check": [C("APP01", ["cat /etc/resolv.conf"], ["nameserver 10.122.10.11"])]},
    {"t": "② realm discover → 必要なパッケージを入れる", "do": [
        D(a, ["dnf install -y realmd", "realm discover minato.local", JOIN_PKGS]) for a in ("APP01", "APP02")],
     "check": [C("APP01", ["realm discover minato.local"], ["realm-name: MINATO.LOCAL", "configured: no"])]},
    {"t": "③ realm join（コンピューターアカウントは OU=LinuxServers に作る）", "do": [
        D(a, ["realm join --computer-ou=\"OU=LinuxServers,DC=minato,DC=local\" -U Administrator minato.local"], ans=["P@ssw0rd"]) for a in ("APP01", "APP02")],
     "check": [C("APP01", ["realm list", "systemctl is-active sssd", "id tanaka@minato.local"], ["configured: kerberos-member", "\nactive", "(linux-admins@minato.local)"]),
               C("DC01", ["Get-ADComputer -Filter * -SearchBase 'OU=LinuxServers,DC=minato,DC=local' | Select-Object Name", "Resolve-DnsName app02.minato.local"], ["APP01", "APP02", "10.122.10.22"])]},
    {"t": "④ ログインできるのは Linux-Admins と Linux-Users だけ（realm permit）", "do": [
        D(a, ["realm deny --all", "realm permit -g linux-admins@minato.local linux-users@minato.local"]) for a in ("APP01", "APP02")],
     "check": [C("APP01", ["realm list"], ["login-policy: allow-permitted-logins", "permitted-groups: linux-admins@minato.local, linux-users@minato.local"])]},
    {"t": "⑤ Linux-Admins は sudo できる", "do": [
        D(a, ["echo '%linux-admins@minato.local ALL=(ALL) ALL' > /etc/sudoers.d/ad-admins", "chmod 440 /etc/sudoers.d/ad-admins", "visudo -c"]) for a in ("APP01", "APP02")],
     "check": [C("APP01", ["visudo -c"], ["parsed OK"])]},
    {"t": "⑥ OPS01 から AD のユーザーで ssh（ホームは自動で作られる）", "do": [], "check": [
        C("OPS01", ["ssh tanaka@minato.local@app01"], ["Creating home directory"], ans=["yes", "Mk#Pass2026"]),
        C("OPS01", ["pwd", "sudo whoami", "exit"], ["/home/tanaka@minato.local", "\nroot"], ans=["Mk#Pass2026"]),
        C("OPS01", ["ssh suzuki@minato.local@app02"], ["Creating home directory for suzuki@minato.local"], ans=["yes", "Mk#Pass2026"]),
        C("OPS01", ["sudo whoami", "exit"], ["is not in the sudoers file"], ans=["Mk#Pass2026"]),
        C("OPS01", ["ssh sato@minato.local@app01"], ["Connection closed by 10.122.10.21 port 22"], ans=["Mk#Pass2026"])]},
]}

# ---------------------------------------------------------------- 123 運用の仕組み
LR_CONF = ["/var/log/minato/*.log {", "    daily", "    rotate 14", "    missingok", "    notifempty", "    compress", "    delaycompress", "    dateext", "    copytruncate", "    su minato minato", "}"]
CHECK_DISK = ["#!/bin/bash", "# 使用率がしきい値以上のファイルシステムを syslog に警告する", "THRESHOLD=80",
              "df -P -x tmpfs -x devtmpfs | awk 'NR>1 {sub(\"%\",\"\",$5); print $5, $6}' | while read use mp; do",
              "  if [ \"$use\" -ge \"$THRESHOLD\" ]; then", "    logger -p user.warning -t diskcheck \"WARNING: ${mp} is ${use}% used\"", "  fi", "done"]
ANS[123] = {"tpl": "odai123", "title": "運用の仕組み（sysstat・logrotate・journald・容量監視）", "secs": [
    {"t": "① sysstat：10 分ごとに性能を記録する（sar）", "do": [
        D("APP01", ["dnf install -y sysstat", "systemctl enable --now sysstat"])],
     "check": [C("APP01", ["systemctl list-timers", "sar -u 1 2"], ["sysstat-collect.timer", "Average:"])]},
    {"t": "② /var/log/minato/*.log を毎日ローテート（14 日分・圧縮・copytruncate）", "do": [
        D("APP01", heredoc("/etc/logrotate.d/minato", LR_CONF) + ["logrotate -d /etc/logrotate.d/minato"])],
     "check": [C("APP01", ["logrotate -vf /etc/logrotate.d/minato", "ls -lh /var/log/minato", "systemctl is-active minato-app"],
                 ["truncating /var/log/minato/app.log", "app.log-2026", "\nactive"])]},
    {"t": "③ journald を永続化（上限 500M）", "do": [
        D("APP01", ["mkdir -p /etc/systemd/journald.conf.d", "printf '[Journal]\\nStorage=persistent\\nSystemMaxUse=500M\\n' > /etc/systemd/journald.conf.d/persistent.conf",
                    "systemctl restart systemd-journald"])],
     "check": [C("APP01", ["reboot"], []),
               C("APP01", ["journalctl --list-boots", "journalctl --disk-usage", "systemctl is-active minato-app"], [" -1 ", "\nactive"])]},
    {"t": "④ 容量の監視：使用率 80% 以上で syslog に警告（スクリプト＋systemd のタイマー 10 分ごと）", "do": [
        D("APP01", heredoc("/usr/local/bin/check_disk.sh", CHECK_DISK) + ["chmod +x /usr/local/bin/check_disk.sh"]
          + heredoc("/etc/systemd/system/check-disk.service", ["[Unit]", "Description=Disk usage check", "", "[Service]", "Type=oneshot", "ExecStart=/usr/local/bin/check_disk.sh"])
          + heredoc("/etc/systemd/system/check-disk.timer", ["[Unit]", "Description=Run disk usage check every 10 minutes", "", "[Timer]", "OnCalendar=*:0/10", "Persistent=true", "",
                                                            "[Install]", "WantedBy=timers.target"])
          + ["systemctl daemon-reload", "systemctl enable --now check-disk.timer"])],
     "check": [C("APP01", ["systemctl list-timers", "systemctl start check-disk.service", "journalctl -t diskcheck"], ["check-disk.timer", "-- No entries --"])]},
    {"t": "⑤ /data を埋めて警告が出ることを確かめる（確かめたら消す）", "do": [], "check": [
        C("APP01", ["fallocate -l 8.5G /data/fill.img", "df -h /data", "systemctl start check-disk.service", "journalctl -t diskcheck", "rm -f /data/fill.img", "df -h /data"],
          ["WARNING: /data is 87% used"])]},
]}

# ---------------------------------------------------------------- 124 パッチ適用
INTERNAL_REPO = heredoc("/etc/yum.repos.d/internal.repo", [
    "[internal-baseos]", "name=Internal Rocky Linux 9 - BaseOS", "baseurl=http://repo01.minato.local/repos/baseos/", "enabled=1", "gpgcheck=1", "gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-Rocky-9", "",
    "[internal-appstream]", "name=Internal Rocky Linux 9 - AppStream", "baseurl=http://repo01.minato.local/repos/appstream/", "enabled=1", "gpgcheck=1", "gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-Rocky-9"])
WU = "HKLM\\Software\\Policies\\Microsoft\\Windows\\WindowsUpdate"


def wsus_gpo(name, ou, group):
    k = "Set-GPRegistryValue -Name %s -Key '%s" % (name, WU)
    return ["New-GPO -Name %s | New-GPLink -Target '%s'" % (name, ou),
            k + "' -ValueName WUServer -Type String -Value 'http://wsus01.minato.local:8530'",
            k + "' -ValueName WUStatusServer -Type String -Value 'http://wsus01.minato.local:8530'",
            k + "' -ValueName TargetGroupEnabled -Type DWord -Value 1",
            k + "' -ValueName TargetGroup -Type String -Value '%s'" % group,
            k + "\\AU' -ValueName UseWUServer -Type DWord -Value 1",
            k + "\\AU' -ValueName AUOptions -Type DWord -Value 4"]


ANS[124] = {"tpl": "odai124", "title": "パッチ適用（社内リポジトリと WSUS）", "secs": [
    {"t": "① REPO01：社内リポジトリ（reposync で取り込み、httpd で公開）", "do": [
        D("REPO01", ["dnf install -y httpd", "dnf reposync --repoid=baseos --repoid=appstream --newest-only --download-metadata -p /var/www/html/repos",
                     "systemctl enable --now httpd", "firewall-cmd --permanent --add-service=http", "firewall-cmd --reload"])],
     "check": [C("REPO01", ["du -sh /var/www/html/repos/*", "curl -s -o /dev/null -w '%{http_code}\\n' http://localhost/repos/baseos/repodata/repomd.xml"], ["1.3G", "200"])]},
    {"t": "② APP01・APP02・DB01 を社内リポジトリに向ける（公開リポジトリは無効に）", "do": [
        D(a, INTERNAL_REPO + ["dnf config-manager --set-disabled baseos appstream extras", "dnf clean all", "dnf repolist"]) for a in ("APP01", "APP02", "DB01")],
     "check": [C("APP01", ["dnf repolist", "dnf updateinfo"], ["internal-baseos", "internal-appstream", "Important Security notice(s)"])]},
    {"t": "③ APP01 で先に試す（セキュリティ更新とカーネル、再起動）", "do": [
        D("APP01", ["dnf check-update --security", "dnf upgrade --security -y", "dnf needs-restarting -r", "reboot"])],
     "check": [C("APP01", ["uname -r", "dnf needs-restarting -r", "dnf history"], ["5.14.0-427.42.1.el9_4.x86_64", "Reboot should not be necessary", "upgrade --security -y"])]},
    {"t": "④ DB01 の MariaDB は版を固定（versionlock）してから更新、APP02 も更新", "do": [
        D("DB01", ["dnf install -y python3-dnf-plugin-versionlock", "dnf versionlock add mariadb-server mariadb", "dnf upgrade -y"]),
        D("APP02", ["dnf upgrade -y", "dnf needs-restarting -r", "reboot"])],
     "check": [C("DB01", ["dnf versionlock list", "rpm -q mariadb-server"], ["mariadb-server-3:10.5.22-1.el9_2.*", "mariadb-server-10.5.22-1.el9_2.x86_64"]),
               C("APP02", ["rpm -q httpd", "uname -r"], ["httpd-2.4.57-11.el9_4.1.x86_64", "5.14.0-427.42.1"])]},
    {"t": "⑤ WSUS01：WSUS（D:\\WSUS）を入れて同期し、グループ Pilot・Production を作る", "do": [
        D("WSUS01", ["Install-WindowsFeature -Name UpdateServices -IncludeManagementTools",
                     "& \"C:\\Program Files\\Update Services\\Tools\\wsusutil.exe\" postinstall CONTENT_DIR=D:\\WSUS",
                     "$wsus = Get-WsusServer", "Set-WsusServerSynchronization -SyncFromMU",
                     "Get-WsusProduct | Where-Object { $_.Product.Title -in ('Windows 11','Microsoft Server Operating System-21H2') } | Set-WsusProduct",
                     "Get-WsusClassification | Where-Object { $_.Classification.Title -in ('Critical Updates','Security Updates','Definition Updates') } | Set-WsusClassification",
                     "$wsus.GetSubscription().StartSynchronization()",
                     "$wsus.CreateComputerTargetGroup('Pilot')", "$wsus.CreateComputerTargetGroup('Production')",
                     "$c = $wsus.GetConfiguration(); $c.TargetingMode = 'Client'; $c.Save()"])],
     "check": [C("WSUS01", ["$wsus = Get-WsusServer", "$wsus.GetSubscription().GetLastSynchronizationInfo()", "$wsus.GetConfiguration().TargetingMode"], ["Succeeded", "Client"])]},
    {"t": "⑥ DC01：GPO で PC を WSUS へ（OU=Pilot → Pilot、OU=Production → Production）", "do": [
        D("DC01", wsus_gpo("WSUS-Pilot", "OU=Pilot,OU=PCs,DC=minato,DC=local", "Pilot") + wsus_gpo("WSUS-Production", "OU=Production,OU=PCs,DC=minato,DC=local", "Production")),
        D("PC01", ["gpupdate /force", "UsoClient StartScan"]), D("PC02", ["gpupdate /force", "UsoClient StartScan"])],
     "check": [C("PC01", ["reg query HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate"], ["http://wsus01.minato.local:8530", "Pilot"]),
               C("WSUS01", ["Get-WsusComputer -ComputerTargetGroups Pilot | Select-Object FullDomainName", "Get-WsusComputer -ComputerTargetGroups Production | Select-Object FullDomainName"],
                 ["pc01.minato.local", "pc02.minato.local"])]},
    {"t": "⑦ Pilot にセキュリティ更新を承認 → PC01 で更新・再起動", "do": [
        D("WSUS01", ["Get-WsusUpdate -Classification Security -Approval Unapproved | Where-Object { $_.Update.Title -like '*Windows 11*' } | Approve-WsusUpdate -Action Install -TargetGroupName Pilot"]),
        D("PC01", ["UsoClient StartScan", "UsoClient StartInstall", "Restart-Computer"])],
     "check": [C("PC01", ["Get-HotFix"], ["KB5046633"]), C("PC02", ["UsoClient StartScan", "Get-HotFix"], [])]},
]}

# ---------------------------------------------------------------- 125 IIS・AD CS
ANS[125] = {"tpl": "odai125", "title": "IIS と AD CS（社内 CA の証明書で HTTPS）", "secs": [
    {"t": "① CA01：エンタープライズのルート CA MINATO-CA と Web 登録（ドメインの Administrator で）", "do": [
        D("CA01", ["logon MINATO\\Administrator"], ans=["P@ssw0rd"]),
        D("CA01", ["Install-WindowsFeature -Name ADCS-Cert-Authority,ADCS-Web-Enrollment -IncludeManagementTools",
                   "Install-AdcsCertificationAuthority -CAType EnterpriseRootCA -CACommonName MINATO-CA -KeyLength 2048 -HashAlgorithmName SHA256 -ValidityPeriod Years -ValidityPeriodUnits 10 -Force",
                   "Install-AdcsWebEnrollment -Force"])],
     "check": [C("CA01", ["certutil -CAInfo", "Get-CATemplate"], ["Enterprise Root CA", "WebServer"])]},
    {"t": "② WEB01：IIS とサイト intranet（www.minato.local）、DNS に www を登録", "do": [
        D("DC01", ["Add-DnsServerResourceRecordCName -ZoneName minato.local -Name www -HostNameAlias web01.minato.local"]),
        D("WEB01", ["Install-WindowsFeature -Name Web-Server,Web-Windows-Auth -IncludeManagementTools",
                    "New-Website -Name intranet -PhysicalPath C:\\Sites\\intranet -Port 80 -HostHeader www.minato.local"])],
     "check": [C("WEB01", ["Get-Website"], ["http *:80:www.minato.local"]), C("LNX01", ["curl -s http://www.minato.local/"], ["MINATO Intranet"])]},
    {"t": "③ WebServer テンプレートで証明書を取って HTTPS に（WEB01 に登録の権限）", "do": [
        D("DC01", ["dsacls \"CN=WebServer,CN=Certificate Templates,CN=Public Key Services,CN=Services,CN=Configuration,DC=minato,DC=local\" /G \"MINATO\\WEB01$:CA;Enroll\""]),
        D("WEB01", ["$r = Get-Certificate -Template WebServer -DnsName www.minato.local,web01.minato.local -SubjectName CN=www.minato.local -CertStoreLocation Cert:\\LocalMachine\\My",
                    "$r.Status", "$t = $r.Certificate.Thumbprint",
                    "New-WebBinding -Name intranet -Protocol https -Port 443 -HostHeader www.minato.local -SslFlags 1",
                    "(Get-WebBinding -Name intranet -Protocol https).AddSslCertificate($t, 'My')"])],
     "check": [C("WEB01", ["Get-ChildItem Cert:\\LocalMachine\\My", "Get-WebBinding -Name intranet"], ["CN=www.minato.local", "https    *:443:www.minato.local 1"])]},
    {"t": "④ 匿名をやめて Windows 認証", "do": [
        D("WEB01", ["Set-WebConfigurationProperty -Filter /system.webServer/security/authentication/anonymousAuthentication -Name enabled -Value false -PSPath IIS:\\ -Location intranet",
                    "Set-WebConfigurationProperty -Filter /system.webServer/security/authentication/windowsAuthentication -Name enabled -Value true -PSPath IIS:\\ -Location intranet"])],
     "check": [C("WEB01", ["Get-WebConfigurationProperty -Filter /system.webServer/security/authentication/windowsAuthentication -Name enabled -PSPath IIS:\\ -Location intranet"], ["True"])]},
    {"t": "⑤ PC01：GPO で CA を信頼（gpupdate）→ 社員で https を開ける", "do": [
        D("PC01", ["gpupdate /force"]), D("PC01", ["logon MINATO\\tanaka"], ans=["Mk#Pass2026"])],
     "check": [C("PC01", ["Get-ChildItem Cert:\\LocalMachine\\Root", "(Invoke-WebRequest -Uri https://www.minato.local/ -UseBasicParsing -UseDefaultCredentials).StatusCode"],
                 ["CN=MINATO-CA, DC=minato, DC=local", "\n200"])]},
    {"t": "⑥ LNX01：CA 証明書を入れて curl で開ける", "do": [
        D("LNX01", ["curl -s -o /etc/pki/ca-trust/source/anchors/minato-ca.crt http://ca01.minato.local/CertEnroll/ca01.minato.local_MINATO-CA.crt", "update-ca-trust"])],
     "check": [C("LNX01", ["trust list | grep -i minato", "curl -s -o /dev/null -w '%{http_code}\\n' https://www.minato.local/", "curl --ntlm -u 'MINATO\\tanaka:Mk#Pass2026' https://www.minato.local/"],
                 ["label: MINATO-CA", "\n401", "MINATO Intranet"])]},
]}

# ---------------------------------------------------------------- 126 WSFC
IQN1 = "iqn.1991-05.com.microsoft:node01.minato.local"
IQN2 = "iqn.1991-05.com.microsoft:node02.minato.local"
TGT = "iqn.1991-05.com.microsoft:stor01-cluster-target"
ANS[126] = {"tpl": "odai126", "title": "Windows フェイルオーバークラスタ（iSCSI の共有ディスク）", "secs": [
    {"t": "① STOR01：iSCSI ターゲット（Witness 1 GB・Data 100 GB、NODE01・NODE02 だけ）", "do": [
        D("STOR01", ["Install-WindowsFeature -Name FS-iSCSITarget-Server -IncludeManagementTools", "New-Item -ItemType Directory -Path D:\\iSCSI",
                     "New-IscsiVirtualDisk -Path D:\\iSCSI\\Witness.vhdx -SizeBytes 1GB", "New-IscsiVirtualDisk -Path D:\\iSCSI\\Data.vhdx -SizeBytes 100GB",
                     "New-IscsiServerTarget -TargetName CLUSTER -InitiatorIds \"IQN:%s\",\"IQN:%s\"" % (IQN1, IQN2),
                     "Add-IscsiVirtualDiskTargetMapping -TargetName CLUSTER -Path D:\\iSCSI\\Witness.vhdx", "Add-IscsiVirtualDiskTargetMapping -TargetName CLUSTER -Path D:\\iSCSI\\Data.vhdx"])],
     "check": [C("STOR01", ["Get-IscsiServerTarget"], [TGT, "LUN:1"])]},
    {"t": "② NODE01・NODE02：iSCSI イニシエーターで接続（再起動後も）、クラスターの機能を入れる", "do": [
        D(n, ["Start-Service MSiSCSI", "Set-Service MSiSCSI -StartupType Automatic", "New-IscsiTargetPortal -TargetPortalAddress 10.126.10.20",
              "Connect-IscsiTarget -NodeAddress %s -IsPersistent $true" % TGT, "Install-WindowsFeature -Name Failover-Clustering -IncludeManagementTools"]) for n in ("NODE01", "NODE02")],
     "check": [C("NODE02", ["Get-IscsiSession | Select-Object TargetNodeAddress,IsPersistent", "Get-Disk"], ["True", "MSFT Virtual HD"]),
               C("STOR01", ["(Get-IscsiServerTarget -TargetName CLUSTER).Status"], ["Connected"])]},
    {"t": "③ NODE01：2 つのディスクを初期化・フォーマット", "do": [
        D("NODE01", ["Set-Disk -Number 1 -IsOffline $false", "Initialize-Disk -Number 1 -PartitionStyle GPT", "New-Partition -DiskNumber 1 -UseMaximumSize -DriveLetter Q",
                     "Format-Volume -DriveLetter Q -FileSystem NTFS -NewFileSystemLabel Witness -Confirm:$false",
                     "Set-Disk -Number 2 -IsOffline $false", "Initialize-Disk -Number 2 -PartitionStyle GPT", "New-Partition -DiskNumber 2 -UseMaximumSize -DriveLetter E",
                     "Format-Volume -DriveLetter E -FileSystem NTFS -NewFileSystemLabel Data -Confirm:$false"])],
     "check": [C("NODE01", ["Get-Volume"], ["Witness", "Data"])]},
    {"t": "④ 検証してクラスター MINATO-CL（10.126.10.50）を作る（ドメインの Administrator で）", "do": [
        D("NODE01", ["logon MINATO\\Administrator"], ans=["P@ssw0rd"]),
        D("NODE01", ["Test-Cluster -Node NODE01,NODE02", "New-Cluster -Name MINATO-CL -Node NODE01,NODE02 -StaticAddress 10.126.10.50"])],
     "check": [C("NODE01", ["Get-ClusterNode", "Get-ClusterQuorum", "Get-ClusterResource"], ["NODE02 2  Up", "MINATO-CL Cluster Disk 1"]),
               C("DC01", ["Resolve-DnsName minato-cl.minato.local"], ["10.126.10.50"])]},
    {"t": "⑤ ファイルサーバー FS-CL（10.126.10.51）と共有 Data（Domain Users は変更）", "do": [
        D("NODE01", ["Add-ClusterFileServerRole -Name FS-CL -Storage \"Cluster Disk 2\" -StaticAddress 10.126.10.51", "New-Item -ItemType Directory -Path E:\\Shares\\Data",
                     "New-SmbShare -Name Data -Path E:\\Shares\\Data -ScopeName FS-CL -FullAccess \"MINATO\\Domain Admins\" -ChangeAccess \"MINATO\\Domain Users\"",
                     "icacls E:\\Shares\\Data /grant \"MINATO\\Domain Users:(OI)(CI)M\""])],
     "check": [C("NODE01", ["Get-ClusterGroup", "Get-SmbShare -Name Data"], ["FS-CL             NODE01    Online", "Data FS-CL     E:\\Shares\\Data"])]},
    {"t": "⑥ PC01 から \\\\FS-CL\\Data を使い、切り替えても使えることを確かめる", "do": [
        D("PC01", ["logon MINATO\\tanaka"], ans=["Mk#Pass2026"])], "check": [
        C("PC01", ["Set-Content -Path \\\\FS-CL\\Data\\report.txt -Value 'Q3 report'", "Get-ChildItem \\\\FS-CL\\Data"], ["report.txt"]),
        C("NODE01", ["Move-ClusterGroup -Name FS-CL -Node NODE02"], ["NODE02"]),
        C("PC01", ["Get-Content \\\\FS-CL\\Data\\report.txt"], ["Q3 report"]),
        J("App.net.powerOff(__T.dev('NODE02').id), App.net.recompute(), 1", "NODE02 の電源を切る（GUI の電源ボタン）"),
        C("NODE01", ["Get-ClusterNode", "Get-ClusterGroup"], ["NODE02 2  Down", "FS-CL             NODE01    Online"]),
        C("PC01", ["Get-Content \\\\FS-CL\\Data\\report.txt"], ["Q3 report"]),
        J("App.net.powerOn(__T.dev('NODE02').id), App.net.recompute(), 1", "NODE02 の電源を入れる"),
        C("NODE01", ["Get-ClusterNode"], ["NODE02 2  Up"])]},
]}

# ---------------------------------------------------------------- 127 Postfix・Squid
SQ = "/etc/squid/squid.conf"
ANS[127] = {"tpl": "odai127", "title": "メールとプロキシ（Postfix・Squid）", "secs": [
    {"t": "① PROXY01：Squid（3128/tcp、社内の 2 セグメントだけ、.games.example は禁止）", "do": [
        D("PROXY01", ["dnf install -y squid", "sed -i '/^acl localnet src/d' " + SQ,
                      "sed -i 's|^acl SSL_ports port 443|acl localnet src 10.127.10.0/24\\nacl localnet src 10.127.20.0/24\\nacl blocked dstdomain .games.example\\nacl SSL_ports port 443|' " + SQ,
                      "sed -i 's|^http_access allow localnet|http_access deny blocked\\nhttp_access allow localnet|' " + SQ,
                      "squid -k parse", "systemctl enable --now squid", "firewall-cmd --permanent --add-service=squid", "firewall-cmd --reload"])],
     "check": [C("PROXY01", ["grep -E '^(acl localnet|acl blocked|http_access)' " + SQ, "ss -lntp | grep 3128"], ["acl blocked dstdomain .games.example", "http_access deny blocked", '"squid"'])]},
    {"t": "② PC01：プロキシ経由で Web を見る", "do": [], "check": [
        C("PC01", ["(Invoke-WebRequest -Uri http://www.example.com/ -UseBasicParsing -Proxy http://proxy01.minato.local:3128).StatusCode",
                   "Invoke-WebRequest -Uri http://www.games.example/ -UseBasicParsing -Proxy http://proxy01.minato.local:3128"], ["\n200", "Access Denied."]),
        C("PROXY01", ["tail -n 2 /var/log/squid/access.log"], ["TCP_MISS/200", "TCP_DENIED/403"])]},
    {"t": "③ MAIL01・APP01：dnf もプロキシ経由にして Postfix を入れる", "do": [
        D(n, ["echo 'proxy=http://proxy01.minato.local:3128' >> /etc/dnf/dnf.conf", "dnf install -y postfix s-nail"]) for n in ("MAIL01", "APP01")],
     "check": [C("PROXY01", ["grep -c 'CONNECT mirrors.rockylinux.org:443' /var/log/squid/access.log"], [])]},
    {"t": "④ MAIL01：Postfix（minato.local あて、Maildir、admin → ops1、社内のサーバーだけ中継）", "do": [
        D("MAIL01", ["postconf -e 'myhostname = mail01.minato.local'", "postconf -e 'mydomain = minato.local'", "postconf -e 'myorigin = $mydomain'", "postconf -e 'inet_interfaces = all'",
                     "postconf -e 'mydestination = $myhostname, localhost.$mydomain, localhost, $mydomain'", "postconf -e 'mynetworks = 127.0.0.0/8, 10.127.10.0/24'",
                     "postconf -e 'home_mailbox = Maildir/'", "echo 'admin:  ops1' >> /etc/aliases", "newaliases", "postfix check",
                     "systemctl enable --now postfix", "firewall-cmd --permanent --add-service=smtp", "firewall-cmd --reload"])],
     "check": [C("MAIL01", ["postconf -n", "postalias -q admin hash:/etc/aliases", "ss -lntp | grep ':25 '"], ["home_mailbox = Maildir/", "\nops1", '"master"'])]},
    {"t": "⑤ APP01：MAIL01 へ送るだけ（null client）", "do": [
        D("APP01", ["postconf -e 'relayhost = [mail01.minato.local]'", "postconf -e 'inet_interfaces = loopback-only'", "postconf -e 'mydestination ='", "postconf -e 'myorigin = $mydomain'",
                    "systemctl enable --now postfix"])],
     "check": [C("APP01", ["echo 'disk usage 85%' | mail -s 'APP01 alert' admin@minato.local", "grep status=sent /var/log/maillog | tail -n 1"], ["relay=mail01.minato.local[10.127.10.25]:25", "status=sent"]),
               C("MAIL01", ["cat /home/ops1/Maildir/new/*"], ["Subject: APP01 alert"])]},
    {"t": "⑥ 取引先（example.net）へも届く。PC01 からの外向きの中継は断られる", "do": [], "check": [
        C("APP01", ["echo 'hello partner' | mail -s 'Order 123' partner@example.net"], []),
        C("MAIL01", ["grep 'partner@example.net' /var/log/maillog | tail -1"], ["relay=mail.example.net[203.0.113.10]:25"]),
        C("EXT01", ["grep Subject /var/spool/mail/partner"], ["Order 123"]),
        C("PC01", ["Send-MailMessage -SmtpServer mail01.minato.local -From pc01@minato.local -To partner@example.net -Subject 'relay?' -Body 'test'"], ["Relay access denied"])]},
]}

# ---------------------------------------------------------------- 128 Pacemaker
STATUS_CONF = heredoc("/etc/httpd/conf.d/status.conf", ["<Location /server-status>", "    SetHandler server-status", "    Require local", "</Location>"])
ANS[128] = {"tpl": "odai128", "title": "Pacemaker の HA クラスター", "secs": [
    {"t": "① 両ノード：HighAvailability リポジトリ、pcs・pacemaker・httpd、firewalld、hacluster のパスワード", "do": [
        D(n, ["dnf config-manager --set-enabled highavailability", "dnf install -y pcs pacemaker fence-agents-all httpd",
              "echo 'hacluster:Ha#Pass2026' | chpasswd", "systemctl enable --now pcsd",
              "firewall-cmd --permanent --add-service=high-availability --add-service=http", "firewall-cmd --reload"]) for n in ("NODE1", "NODE2")],
     "check": [C("NODE2", ["ss -lntp | grep 2224"], ['"pcsd"'])]},
    {"t": "② NODE1：pcs host auth → cluster setup（webcluster）", "do": [
        D("NODE1", ["pcs host auth node1.minato.local node2.minato.local -u hacluster -p 'Ha#Pass2026'",
                    "pcs cluster setup webcluster node1.minato.local node2.minato.local --start --enable"])],
     "check": [C("NODE1", ["pcs status"], ["Online: [ node1.minato.local node2.minato.local ]"]),
               C("NODE2", ["pcs quorum status | grep -E 'Quorate|Flags'"], ["Quorate:          Yes", "2Node"])]},
    {"t": "③ STONITH（演習では無効にする）", "do": [D("NODE1", ["pcs property set stonith-enabled=false"])],
     "check": [C("NODE1", ["pcs property"], ["stonith-enabled=false"])]},
    {"t": "④ 両ノード：Apache の server-status（ローカルからだけ）", "do": [D(n, STATUS_CONF) for n in ("NODE1", "NODE2")], "check": []},
    {"t": "⑤ webgroup = VIP（10.128.10.100）＋ WEB", "do": [
        D("NODE1", ["pcs resource create VIP ocf:heartbeat:IPaddr2 ip=10.128.10.100 cidr_netmask=24 op monitor interval=30s --group webgroup",
                    "pcs resource create WEB ocf:heartbeat:apache configfile=/etc/httpd/conf/httpd.conf statusurl=\"http://127.0.0.1/server-status\" op monitor interval=1min --group webgroup"])],
     "check": [C("NODE1", ["pcs status resources", "ip -4 a show eth0 | grep inet"], ["Started node1.minato.local", "10.128.10.100/24 scope global secondary"])]},
    {"t": "⑥ CL01 から www.minato.local。standby・move・ノードの停止で切り替わる", "do": [], "check": [
        C("CL01", ["curl -s http://www.minato.local/"], ["served by node1"]),
        C("NODE1", ["pcs node standby node1.minato.local"], []), C("CL01", ["curl -s http://www.minato.local/"], ["served by node2"]),
        C("NODE1", ["pcs node unstandby node1.minato.local", "pcs resource move webgroup node1.minato.local", "pcs constraint"], ["running on node 'node1.minato.local'"]),
        J("App.net.powerOff(__T.dev('NODE1').id), 1", "NODE1 の電源を切る"),
        C("CL01", ["curl -s http://www.minato.local/"], ["served by node2"]),
        J("App.net.powerOn(__T.dev('NODE1').id), 1", "NODE1 の電源を入れる"),
        C("NODE1", ["pcs status nodes", "pcs resource move webgroup node1.minato.local", "pcs status resources"], ["Online: [ node1.minato.local node2.minato.local ]", "Started node1.minato.local"], fresh=True)]},
]}

# ---------------------------------------------------------------- 129 Apache → Tomcat → PostgreSQL
PW = "App#Db2026"
PGDATA = "/var/lib/pgsql/data"
ANS[129] = {"tpl": "odai129", "title": "Java の 3 層（Apache → Tomcat → PostgreSQL）", "secs": [
    {"t": "① DB01：PostgreSQL（appdb・ユーザー app、APP01 からだけパスワードで接続）", "do": [
        D("DB01", ["dnf install -y postgresql-server", "postgresql-setup --initdb",
                   "sed -i \"s/^#listen_addresses = 'localhost'/listen_addresses = '*'/\" %s/postgresql.conf" % PGDATA,
                   "sed -i \"s/^#password_encryption = md5/password_encryption = scram-sha-256/\" %s/postgresql.conf" % PGDATA,
                   "echo 'host    appdb           app             10.129.20.21/32         scram-sha-256' >> %s/pg_hba.conf" % PGDATA,
                   "systemctl enable --now postgresql",
                   "sudo -u postgres psql -c \"CREATE USER app WITH PASSWORD '%s';\"" % PW, "sudo -u postgres psql -c 'CREATE DATABASE appdb OWNER app;'",
                   "firewall-cmd --permanent --add-service=postgresql", "firewall-cmd --reload"])],
     "check": [C("DB01", ["ss -lntp | grep 5432", "sudo -u postgres psql -l"], ["0.0.0.0:5432", "appdb"])]},
    {"t": "② APP01：schema.sql で表を作る（psql）", "do": [
        D("APP01", ["dnf install -y postgresql", "psql -h db01.minato.local -U app -d appdb -f /root/schema.sql"], ans=[PW])],
     "check": [C("APP01", ["PGPASSWORD='%s' psql -h db01.minato.local -U app -d appdb -c 'SELECT * FROM orders ORDER BY id;'" % PW], ["A4 paper"])]},
    {"t": "③ APP01：Tomcat に minato-order.war、/etc/minato/app.properties（tomcat だけ読める）", "do": [
        D("APP01", ["dnf install -y tomcat", "mkdir -p /etc/minato",
                    "sed -e 's/DB_HOST/db01.minato.local/' -e 's/DB_NAME/appdb/' -e 's/DB_USER/app/' -e 's/DB_PASSWORD/%s/' /root/app.properties.sample > /etc/minato/app.properties" % PW,
                    "chown root:tomcat /etc/minato/app.properties", "chmod 640 /etc/minato/app.properties",
                    "cp /root/minato-order.war /var/lib/tomcat/webapps/", "systemctl enable --now tomcat",
                    "firewall-cmd --permanent --add-port=8080/tcp", "firewall-cmd --reload"])],
     "check": [C("APP01", ["ls -l /etc/minato/app.properties", "curl -s http://localhost:8080/minato-order/health"], ["-rw-r-----", "OK db=appdb user=app"])]},
    {"t": "④ WEB01：Apache で /order/ を Tomcat へ（SELinux の httpd_can_network_connect）", "do": [
        D("WEB01", ["dnf install -y httpd"] + heredoc("/etc/httpd/conf.d/order.conf", ["ProxyPass        /order/ http://app01.minato.local:8080/minato-order/",
                                                                                      "ProxyPassReverse /order/ http://app01.minato.local:8080/minato-order/"])
          + ["httpd -t", "setsebool -P httpd_can_network_connect 1", "systemctl enable --now httpd", "firewall-cmd --permanent --add-service=http", "firewall-cmd --reload"])],
     "check": [C("WEB01", ["curl -s http://localhost/order/"], ["orders: 3"])]},
    {"t": "⑤ CL01 から http://www.minato.local/order/ で一覧と追加（POST）", "do": [], "check": [
        C("CL01", ["curl -s http://www.minato.local/order/", "curl -s -X POST 'http://www.minato.local/order/orders?item=pen&qty=3'", "curl -s http://www.minato.local/order/orders"],
          ["orders: 3", "created id=4", "4,pen,3"]),
        C("DB01", ["sudo -u postgres psql -d appdb -c 'SELECT count(*) FROM orders;'"], [" 4"])]},
]}
