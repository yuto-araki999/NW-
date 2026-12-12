from harness import H
h=H()
h.tpl("odai124")
# --- Linux: the internal repository ---
o=h.run("APP01",["dnf check-update"])
h.ok("Curl error (28)" in o and "Cannot prepare internal mirrorlist" in o, "APP01 cannot reach the public mirrors", o)
o=h.run("REPO01",["dnf install -y httpd","dnf reposync --repoid=baseos --repoid=appstream --newest-only --download-metadata -p /var/www/html/repos","du -sh /var/www/html/repos/*","systemctl enable --now httpd","firewall-cmd --permanent --add-service=http","firewall-cmd --reload"])
h.ok("baseos metadata download complete." in o and "appstream metadata download complete." in o and "1.3G" in o, "reposync with metadata", o)
repo=["cat > /etc/yum.repos.d/internal.repo <<'EOF'","[internal-baseos]","name=Internal Rocky Linux 9 - BaseOS","baseurl=http://repo01.minato.local/repos/baseos/","enabled=1","gpgcheck=1","gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-Rocky-9","","[internal-appstream]","name=Internal Rocky Linux 9 - AppStream","baseurl=http://repo01.minato.local/repos/appstream/","enabled=1","gpgcheck=1","gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-Rocky-9","EOF"]
o=h.run("APP01",repo+["dnf repolist"])
h.ok("Curl error (28)" in o, "public repos still enabled: dnf fails", o)
o=h.run("APP01",["dnf config-manager --set-disabled baseos appstream extras","dnf clean all","dnf repolist","dnf check-update --security; echo rc=$?","dnf updateinfo"])
h.ok("internal-baseos" in o and "rc=100" in o and "kernel.x86_64" in o and "Important Security notice(s)" in o, "updates from the internal repository", o)
o=h.run("APP01",["dnf upgrade --security -y","dnf needs-restarting -r; echo rc=$?","uname -r","grubby --default-kernel"])
h.ok("Complete!" in o and "Reboot is required" in o and "rc=1" in o and "427.13.1" in o.split("uname -r")[1] and "vmlinuz-5.14.0-427.42.1" in o, "security updates installed, reboot needed", o)
o=h.run("APP01",["reboot"]); o=h.run("APP01",["uname -r","dnf needs-restarting -r","dnf check-update; echo rc=$?","dnf history"])
h.ok("5.14.0-427.42.1.el9_4.x86_64" in o and "Reboot should not be necessary" in o and "systemd.x86_64" in o and "upgrade --security -y" in o, "new kernel after reboot; bugfix updates remain", o)
o=h.run("APP01",["dnf history undo last -y"])
h.ok("Cannot find rpm nevra" in o, "undo needs the old packages (newest-only mirror)", o)
# --- DB01: versionlock ---
o=h.run("DB01",repo+["dnf config-manager --set-disabled baseos appstream extras","rpm -q mariadb-server","dnf install -y python3-dnf-plugin-versionlock","dnf versionlock add mariadb-server mariadb","dnf versionlock list","dnf upgrade -y","rpm -q mariadb-server"])
h.ok("Adding versionlock on: mariadb-server-3:10.5.22-1.el9_2.*" in o and o.count("mariadb-server-10.5.22-1.el9_2.x86_64")>=2 and "mariadb-server-10.5.27" not in o, "mariadb stays locked", o)
o=h.run("DB01",["dnf check-update mariadb-server; echo rc=$?"])
h.ok("rc=0" in o, "locked package is not offered", o)
# --- APP02: the repository's cache: the server syncs again, the client still has the old metadata until clean ---
o=h.run("APP02",repo+["dnf config-manager --set-disabled baseos appstream extras","dnf -y upgrade httpd","rpm -q httpd","systemctl is-active httpd"])
h.ok("httpd-2.4.57-11.el9_4.1.x86_64" in o and "\nactive" in o, "httpd updated on APP02", o)
o=h.run("APP02",["dnf needs-restarting -s","systemctl restart httpd","dnf needs-restarting -s"])
h.ok("httpd.service" in o.split("systemctl restart httpd")[0] and "httpd.service" not in o.split("systemctl restart httpd")[1], "needs-restarting -s lists httpd until restart", o)
# --- Windows: WSUS ---
o=h.run("WSUS01",["Install-WindowsFeature -Name UpdateServices -IncludeManagementTools","Get-WsusServer"])
h.ok("Success" in o and "Service Unavailable" in o, "WSUS installed, not configured yet", o)
o=h.run("WSUS01",["& \"C:\\Program Files\\Update Services\\Tools\\wsusutil.exe\" postinstall CONTENT_DIR=D:\\WSUS","$wsus = Get-WsusServer","$wsus","Set-WsusServerSynchronization -SyncFromMU",
  "Get-WsusProduct | Where-Object { $_.Product.Title -in ('Windows 11','Microsoft Server Operating System-21H2') } | Set-WsusProduct",
  "Get-WsusClassification | Where-Object { $_.Classification.Title -in ('Critical Updates','Security Updates','Definition Updates') } | Set-WsusClassification",
  "$wsus.GetSubscription().StartSynchronization()","$wsus.GetSubscription().GetLastSynchronizationInfo()",
  "$wsus.CreateComputerTargetGroup('Pilot')","$wsus.CreateComputerTargetGroup('Production')","$c = $wsus.GetConfiguration(); $c.TargetingMode = 'Client'; $c.Save()","$wsus.GetConfiguration().TargetingMode","Get-WsusUpdate -Approval Unapproved"])
h.ok("Post install has successfully completed" in o and "PortNumber" in o and "Succeeded" in o and "Client" in o and "5046633" in o and "5046616" in o, "WSUS configured and synced", o)
o=h.run("DC01",["New-GPO -Name WSUS-Pilot | New-GPLink -Target 'OU=Pilot,OU=PCs,DC=minato,DC=local'",
  "Set-GPRegistryValue -Name WSUS-Pilot -Key 'HKLM\\Software\\Policies\\Microsoft\\Windows\\WindowsUpdate' -ValueName WUServer -Type String -Value 'http://wsus01.minato.local:8530'",
  "Set-GPRegistryValue -Name WSUS-Pilot -Key 'HKLM\\Software\\Policies\\Microsoft\\Windows\\WindowsUpdate' -ValueName WUStatusServer -Type String -Value 'http://wsus01.minato.local:8530'",
  "Set-GPRegistryValue -Name WSUS-Pilot -Key 'HKLM\\Software\\Policies\\Microsoft\\Windows\\WindowsUpdate' -ValueName TargetGroupEnabled -Type DWord -Value 1",
  "Set-GPRegistryValue -Name WSUS-Pilot -Key 'HKLM\\Software\\Policies\\Microsoft\\Windows\\WindowsUpdate' -ValueName TargetGroup -Type String -Value 'Pilot'",
  "Set-GPRegistryValue -Name WSUS-Pilot -Key 'HKLM\\Software\\Policies\\Microsoft\\Windows\\WindowsUpdate\\AU' -ValueName UseWUServer -Type DWord -Value 1",
  "Set-GPRegistryValue -Name WSUS-Pilot -Key 'HKLM\\Software\\Policies\\Microsoft\\Windows\\WindowsUpdate\\AU' -ValueName AUOptions -Type DWord -Value 4"])
h.ok("WSUS-Pilot" in o and "Error" not in o, "GPO for the pilot PCs", o)
o=h.run("PC01",["UsoClient StartScan","Get-WindowsUpdateLog","Get-Content \"$env:USERPROFILE\\Desktop\\WindowsUpdate.log\" -Tail 3"])
h.ok("8024402C" in o, "before the GPO: Microsoft Update unreachable", o)
o=h.run("PC01",["gpupdate /force","reg query HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate","UsoClient StartScan"])
h.ok("WUServer" in o and "http://wsus01.minato.local:8530" in o, "policy applied", o)
o=h.run("WSUS01",["Get-WsusComputer","Get-WsusComputer -ComputerTargetGroups Pilot | Select-Object FullDomainName"])
h.ok("pc01.minato.local" in o.split("Get-WsusComputer -ComputerTargetGroups")[1], "PC01 registered in Pilot (client-side targeting)", o)
o=h.run("WSUS01",["Get-WsusUpdate -Classification Security -Approval Unapproved | Where-Object { $_.Update.Title -like '*Windows 11*' } | Approve-WsusUpdate -Action Install -TargetGroupName Pilot","Get-WsusUpdate -Approval Approved"])
h.ok("5046633" in o and "Install" in o, "approved for Pilot", o)
o=h.run("PC01",["UsoClient StartScan","UsoClient StartInstall","Get-HotFix","Restart-Computer"])
o=h.run("PC01",["Get-HotFix","Get-WinEvent -LogName System -MaxEvents 3"])
h.ok("KB5046633" in o and "Installation Successful" in o, "PC01 installed the CU after the restart", o)
o=h.run("PC02",["gpupdate /force","UsoClient StartScan","UsoClient StartInstall","Get-HotFix"])
h.ok("KB5046633" not in o, "PC02 (no GPO): nothing from WSUS", o)
h.done()
