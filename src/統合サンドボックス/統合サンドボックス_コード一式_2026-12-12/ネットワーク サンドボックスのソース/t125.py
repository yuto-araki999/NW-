from harness import H
h=H()
h.tpl("odai125")
# --- ① CA01: enterprise root CA (needs Enterprise Admins) ---
o=h.run("CA01",["Install-WindowsFeature -Name ADCS-Cert-Authority,ADCS-Web-Enrollment -IncludeManagementTools",
  "Install-AdcsCertificationAuthority -CAType EnterpriseRootCA -CACommonName MINATO-CA -KeyLength 2048 -HashAlgorithmName SHA256 -ValidityPeriod Years -ValidityPeriodUnits 10 -Force"])
h.ok("Success" in o and "ERROR_DS_INSUFF_ACCESS_RIGHTS" in o, "local Administrator cannot install an enterprise CA", o)
h.run("CA01",["logon MINATO\\Administrator"],["P@ssw0rd"])
o=h.run("CA01",["Install-AdcsCertificationAuthority -CAType EnterpriseRootCA -CACommonName MINATO-CA -KeyLength 2048 -HashAlgorithmName SHA256 -ValidityPeriod Years -ValidityPeriodUnits 10 -Force",
  "Install-AdcsWebEnrollment -Force","certutil -CAInfo","Get-CATemplate","Get-Service CertSvc"])
h.ok("Enterprise Root CA" in o and "WebServer" in o and "Running" in o, "MINATO-CA installed with web enrollment", o)
o=h.run("CA01",["Install-AdcsCertificationAuthority -CAType EnterpriseRootCA -CACommonName MINATO-CA -Force"])
h.ok("already installed" in o, "second install refused", o)
# --- ② WEB01: IIS site ---
o=h.run("DC01",["Add-DnsServerResourceRecordCName -ZoneName minato.local -Name www -HostNameAlias web01.minato.local","Resolve-DnsName www.minato.local"])
h.ok("web01.minato.local" in o and "10.125.10.21" in o, "www CNAME", o)
o=h.run("WEB01",["Get-Website","Install-WindowsFeature -Name Web-Server,Web-Windows-Auth -IncludeManagementTools","Get-Website",
  "New-Website -Name intranet -PhysicalPath C:\\Sites\\intranet -Port 80 -HostHeader www.minato.local","Get-Website","appcmd list site"])
h.ok("not recognized" in o.split("Install-WindowsFeature")[0] and "Default Web Site" in o and "http *:80:www.minato.local" in o and 'SITE "intranet" (id:2,bindings:http/*:80:www.minato.local,state:Started)' in o, "IIS installed, intranet site", o)
o=h.run("LNX01",["curl -s http://www.minato.local/","curl -sI http://web01.minato.local/","curl -s http://www.minato.local/nothing.html | grep '<h2>'"])
h.ok("MINATO Intranet" in o and "Server: Microsoft-IIS/10.0" in o and "404 - File or directory not found." in o, "host header selects the site", o)
o=h.run("WEB01",["New-Website -Name dup -PhysicalPath C:\\Sites\\intranet -Port 80 -HostHeader www.minato.local","Get-Website -Name dup","Remove-Website -Name dup"])
h.ok("Stopped" in o.split("Get-Website -Name dup")[1], "duplicate binding: the new site does not start", o)
# --- ③ certificate ---
o=h.run("WEB01",["$r = Get-Certificate -Template WebServer -DnsName www.minato.local,web01.minato.local -SubjectName CN=www.minato.local -CertStoreLocation Cert:\\LocalMachine\\My"])
h.ok("CERTSRV_E_TEMPLATE_DENIED" in o, "WebServer template: the computer may not enroll yet", o)
o=h.run("DC01",["dsacls \"CN=WebServer,CN=Certificate Templates,CN=Public Key Services,CN=Services,CN=Configuration,DC=minato,DC=local\" /G \"MINATO\\WEB01$:CA;Enroll\""])
h.ok("web01$" in o.lower() and "completed successfully" in o, "enroll permission for WEB01$", o)
o=h.run("WEB01",["$r = Get-Certificate -Template WebServer -DnsName www.minato.local,web01.minato.local -SubjectName CN=www.minato.local -CertStoreLocation Cert:\\LocalMachine\\My",
  "$r.Status","Get-ChildItem Cert:\\LocalMachine\\My","$t = $r.Certificate.Thumbprint",
  "New-WebBinding -Name intranet -Protocol https -Port 443 -HostHeader www.minato.local -SslFlags 1"])
h.ok("Issued" in o and "CN=www.minato.local" in o, "certificate issued", o)
o=h.run("LNX01",["curl https://www.minato.local/; echo rc=$?"])
h.ok("rc=35" in o, "https binding without a certificate: TLS fails", o)
o=h.run("WEB01",["(Get-WebBinding -Name intranet -Protocol https).AddSslCertificate($t, 'My')","Get-WebBinding -Name intranet"])
h.ok("https    *:443:www.minato.local 1" in o, "certificate bound", o)
o=h.run("LNX01",["curl https://www.minato.local/; echo rc=$?","curl -k https://www.minato.local/"])
h.ok("rc=60" in o and "MINATO Intranet" in o, "Linux does not trust MINATO-CA yet", o)
o=h.run("CA01",["certutil -store My"])
h.ok("Template: WebServer" in o or "CN=MINATO-CA" in o, "certutil -store", o)
# --- ④ Windows authentication ---
o=h.run("WEB01",["Set-WebConfigurationProperty -Filter /system.webServer/security/authentication/anonymousAuthentication -Name enabled -Value false -PSPath IIS:\\ -Location intranet",
  "Set-WebConfigurationProperty -Filter /system.webServer/security/authentication/windowsAuthentication -Name enabled -Value true -PSPath IIS:\\ -Location intranet",
  "Get-WebConfigurationProperty -Filter /system.webServer/security/authentication/windowsAuthentication -Name enabled -PSPath IIS:\\ -Location intranet"])
h.ok("True" in o, "Windows authentication on", o)
# --- ⑤ PC01 ---
o=h.run("PC01",["Invoke-WebRequest -Uri https://www.minato.local/ -UseBasicParsing -UseDefaultCredentials"])
h.ok("Could not establish trust relationship" in o, "PC01 before gpupdate: untrusted", o)
o=h.run("PC01",["gpupdate /force","Get-ChildItem Cert:\\LocalMachine\\Root","Invoke-WebRequest -Uri https://www.minato.local/ -UseBasicParsing"])
h.ok("CN=MINATO-CA, DC=minato, DC=local" in o and "401 - Unauthorized" in o, "trusted after gpupdate; local admin gets 401", o)
h.run("PC01",["logon MINATO\\tanaka"],["Mk#Pass2026"])
o=h.run("PC01",["(Invoke-WebRequest -Uri https://www.minato.local/ -UseBasicParsing -UseDefaultCredentials).StatusCode","curl.exe -s --negotiate -u : https://www.minato.local/"])
h.ok("\n200" in o and "MINATO Intranet" in o, "tanaka: Windows authentication works", o)
# --- ⑥ LNX01 ---
o=h.run("LNX01",["curl -s http://ca01.minato.local/CertEnroll/","curl -s -o /etc/pki/ca-trust/source/anchors/minato-ca.crt http://ca01.minato.local/CertEnroll/ca01.minato.local_MINATO-CA.crt",
  "update-ca-trust","trust list | grep -i minato","curl -s -o /dev/null -w '%{http_code}\\n' https://www.minato.local/","curl --ntlm -u 'MINATO\\tanaka:Mk#Pass2026' https://www.minato.local/"])
h.ok("MINATO-CA.crt" in o and "label: MINATO-CA" in o and "\n401" in o and "MINATO Intranet" in o, "Linux trusts MINATO-CA and authenticates with NTLM", o)
o=h.run("WEB01",["Get-Content C:\\inetpub\\logs\\LogFiles\\W3SVC2\\u_ex"+__import__("datetime").datetime.now(__import__("datetime").timezone.utc).strftime("%y%m%d")+".log -Tail 2"])
h.ok("tanaka" in o and " 200 " in o, "W3C log has the user", o)
# --- stop the site: refused ---
o=h.run("WEB01",["Stop-Website -Name intranet","Get-Website -Name intranet"])
o2=h.run("LNX01",["curl -s http://www.minato.local/ | grep -o '<title>.*</title>'"])
h.ok("Stopped" in o and "IIS Windows Server" in o2, "stopped site: the Default Web Site (*:80:) answers instead", o+o2)
h.done()
