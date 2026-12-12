"""障害対応のお題 130〜138（サーバー編 3）：テンプレートを開くと申告どおりの症状が出て、解答例どおりに直すと戻ることを確かめる。
python3 test_tshoot_sv3.py [ts130_1 ...]"""
import sys, re
from harness import H

TGT = "iqn.1991-05.com.microsoft:stor01-cluster-target"
T = {}


def t(f):
    T[f.__name__[1:]] = f
    return f


# ---------------- 130 ファイル共有（121）
@t
def tts130_1(h):
    o = h.run("WEB01", ["curl -s http://localhost/"]); h.ok("<h1>MINATO</h1>" in o, "WEB01 still serves the NFS page", o)
    o = h.run("WEB02", ["curl -s http://localhost/ | head -3", "df -hT | grep nfs", "mount -a"]); h.ok("Test Page" in o and "/var/www/html" not in o.split("mount -a")[0].split("grep nfs")[1] and "access denied by server" in o, "WEB02: the web export is not mounted, mount -a refused", o)
    o = h.run("FS01", ["exportfs -v", "cat /etc/exports"]); h.ok("10.121.10.21(" in o and "10.121.10.0/24" not in o.split("exportfs -v")[1].split("cat /etc")[0], "the web export is limited to WEB01", o)
    h.run("FS01", ["sed -i 's#^/srv/nfs/web     10.121.10.21(#/srv/nfs/web     10.121.10.0/24(#' /etc/exports", "exportfs -r"])
    o = h.run("WEB02", ["mount -a", "curl -s http://localhost/"]); h.ok("<h1>MINATO</h1>" in o, "fix (exports back to /24, exportfs -r, mount -a): WEB02 serves the page", o)


@t
def tts130_2(h):
    o = h.run("PC01", ["Get-Content S:\\週報.txt", "Set-Content S:\\週報2.txt -Value 'test'"]); h.ok("今週の報告" in o and ("denied" in o.lower() or "拒否" in o), "PC01 reads but cannot write", o)
    o = h.run("FS01", ["ls -ld /srv/samba/sales"]); h.ok("drwxr-s---" in o, "sales is 2750", o)
    h.run("FS01", ["chmod 2770 /srv/samba/sales"])
    o = h.run("PC01", ["Set-Content S:\\週報2.txt -Value 'test'", "Get-ChildItem S:\\"]); h.ok("週報2.txt" in o and "denied" not in o.lower(), "fix (chmod 2770): writes work", o)


# ---------------- 131 AD 参加（122）
@t
def tts131_1(h):
    o = h.run("OPS01", ["ssh tanaka@minato.local@app01"], ["Mk#Pass2026"]); h.ok("Permission denied" in o, "tanaka refused on APP01", o)
    o = h.run("APP01", ["id tanaka@minato.local", "systemctl status sssd", "journalctl -u sssd -n 5"]); h.ok("no such user" in o and "failed" in o and "permissions check failed" in o, "sssd failed: sssd.conf permissions", o)
    h.run("APP01", ["chmod 600 /etc/sssd/sssd.conf", "systemctl restart sssd"])
    o = h.run("OPS01", ["ssh tanaka@minato.local@app01"], ["Mk#Pass2026"]); h.ok("]$" in o or "Last login" in o, "fix (chmod 600, restart sssd): tanaka logs in", o)
    h.run("OPS01", ["exit"])


@t
def tts131_2(h):
    o = h.run("OPS01", ["ssh suzuki@minato.local@app02"], ["Mk#Pass2026"]); h.ok("Connection closed" in o, "suzuki refused on APP02", o)
    o = h.run("OPS01", ["ssh tanaka@minato.local@app02"], ["Mk#Pass2026"]); h.ok("Connection closed" not in o, "tanaka still allowed", o); h.run("OPS01", ["exit"])
    o = h.run("APP02", ["realm list", "grep simple_allow /etc/sssd/sssd.conf", "grep 'Access denied' /var/log/secure | tail -1"])
    h.ok("permitted-groups: linux-admins@minato.local" in o and "linux-users" not in o.split("grep simple_allow")[1].split("grep 'Access")[0] and "suzuki@minato.local" in o, "simple_allow_groups lacks linux-users", o)
    h.run("APP02", ["realm permit -g linux-users@minato.local"])
    o = h.run("OPS01", ["ssh suzuki@minato.local@app02"], ["Mk#Pass2026"]); h.ok("Connection closed" not in o and ("]$" in o or "Last login" in o), "fix (realm permit -g linux-users): suzuki logs in", o)
    h.run("OPS01", ["exit"])


# ---------------- 132 運用（123）：性能・容量
@t
def tts132_1(h):
    o = h.run("APP01", ["df -h /", "du -sh /var/log", "journalctl -t diskcheck | tail -1"]); h.ok("WARNING: / is 9" in o and " 9" in o.split("du -sh")[0], "/ is over 90% and diskcheck warns", o)
    o = h.run("APP01", ["dnf install -y lsof", "lsof +L1"]); h.ok("(deleted)" in o and "app.log" in o and "java" in o, "lsof +L1 shows the deleted log held by java", o)
    h.run("APP01", ["systemctl restart minato-app"])
    o = h.run("APP01", ["df -h /", "lsof +L1; echo rc=$?", "ls /var/log/minato"]); h.ok("rc=1" in o and "app.log" in o, "fix (restart the app): space is back, a new app.log", o)
    pct = int([l for l in o.splitlines() if l.endswith(" /") and l.startswith("/dev")][-1].split()[4].rstrip("%")); h.ok(pct < 30, "/ below 30%% (%d%%)" % pct, o)


@t
def tts132_2(h):
    o = h.run("APP01", ["uptime", "top -b -n 1 | head -12", "sar -u | tail -6", "sar -q | tail -4"]); h.ok("pigz" in o and "load average" in o, "top shows pigz using the CPU", o)
    pid = [l.split()[0] for l in o.splitlines() if "pigz" in l][0]
    o = h.run("APP01", ["ps -o pid,etime,%cpu,cmd -p " + pid]); h.ok("/data/backup/minato-20261120.tar" in o, "ps shows the long-running compression", o)
    h.run("APP01", ["kill " + pid])
    o = h.run("APP01", ["pgrep pigz; echo rc=$?", "top -b -n 1 | head -5"]); h.ok("rc=1" in o, "fix (kill): pigz gone", o)


@t
def tts132_3(h):
    o = h.run("APP01", ["ls -lh /var/log/minato", "journalctl -u logrotate -n 8"]); h.ok(re.search(r"\b2\.\dG .* app\.log\n", o) and "writable by group or others" in o, "logrotate ignores the config", o)
    o = h.run("APP01", ["ls -l /etc/logrotate.d/minato"]); h.ok("-rw-rw-rw-" in o, "config is 666", o)
    h.run("APP01", ["chmod 644 /etc/logrotate.d/minato"])
    o = h.run("APP01", ["logrotate -v /etc/logrotate.conf", "ls -lh /var/log/minato"]); h.ok("app.log-2026" in o, "fix (chmod 644): rotation works again", o)


# ---------------- 133 パッチ（124）
@t
def tts133_1(h):
    o = h.run("APP02", ["dnf clean all", "dnf check-update"]); h.ok("Failed to download metadata for repo 'internal-baseos'" in o, "APP02 dnf fails", o)
    o = h.run("APP02", ["curl -I http://repo01.minato.local/repos/baseos/; echo rc=$?"]); h.ok("rc=7" in o, "curl: no route to host", o)
    o = h.run("REPO01", ["firewall-cmd --list-services", "systemctl is-active httpd"]); h.ok("http" not in o.split("--list-services")[1].split("systemctl")[0].replace("dhcpv6-client", "") and "\nactive" in o, "http not allowed in firewalld", o)
    h.run("REPO01", ["firewall-cmd --permanent --add-service=http", "firewall-cmd --reload"])
    o = h.run("APP02", ["dnf check-update; echo rc=$?"]); h.ok("rc=0" in o or "rc=100" in o, "fix (allow http): dnf works", o)


@t
def tts133_2(h):
    o = h.run("WSUS01", ["Get-WsusComputer -ComputerTargetGroups 'Unassigned Computers' | Select-Object FullDomainName"]); h.ok("pc01.minato.local" in o, "PC01 in Unassigned Computers", o)
    o = h.run("PC01", ["reg query HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate"]); h.ok("Pilots" in o, "TargetGroup is Pilots", o)
    h.run("DC01", ["Set-GPRegistryValue -Name WSUS-Pilot -Key 'HKLM\\Software\\Policies\\Microsoft\\Windows\\WindowsUpdate' -ValueName TargetGroup -Type String -Value 'Pilot'"])
    h.run("PC01", ["gpupdate /force", "UsoClient StartScan"])
    o = h.run("WSUS01", ["Get-WsusComputer -ComputerTargetGroups Pilot | Select-Object FullDomainName"]); h.ok("pc01.minato.local" in o, "fix (TargetGroup Pilot): PC01 back in Pilot", o)


# ---------------- 134 IIS（125）
@t
def tts134_1(h):
    o = h.run("LNX01", ["curl -s https://www.minato.local/; echo rc=$?"]); h.ok("rc=35" in o, "TLS fails", o)
    o = h.run("WEB01", ["Get-WebBinding -Name intranet", "Get-ChildItem Cert:\\LocalMachine\\My"]); h.ok("https    *:443:www.minato.local 1" in o and "CN=www.minato.local" in o, "binding exists, certificate still in the store", o)
    h.run("WEB01", ["$t = (Get-ChildItem Cert:\\LocalMachine\\My | Where-Object { $_.Subject -eq 'CN=www.minato.local' }).Thumbprint",
                    "(Get-WebBinding -Name intranet -Protocol https).AddSslCertificate($t, 'My')"])
    o = h.run("LNX01", ["curl -s -o /dev/null -w '%{http_code}\\n' https://www.minato.local/"]); h.ok("401" in o, "fix (AddSslCertificate): https answers again", o)


@t
def tts134_2(h):
    o = h.run("LNX01", ["curl -s http://www.minato.local/ | grep -o '<title>.*</title>'"]); h.ok("IIS Windows Server" in o, "the default page answers", o)
    o = h.run("WEB01", ["Get-Website"]); h.ok("Stopped" in o, "intranet is stopped", o)
    h.run("WEB01", ["Start-Website -Name intranet"])
    o = h.run("LNX01", ["curl -s -o /dev/null -w '%{http_code}\\n' http://www.minato.local/"]); h.ok("401" in o, "fix (Start-Website): the intranet answers (401 = Windows authentication)", o)


# ---------------- 135 WSFC（126）
@t
def tts135_1(h):
    o = h.run("PC01", ["Get-ChildItem \\\\FS-CL\\Data"]); h.ok("report.txt" not in o, "\\\\FS-CL\\Data unavailable", o)
    h.run("NODE02", ["logon MINATO\\Administrator"], ["P@ssw0rd"])
    o = h.run("NODE02", ["Get-ClusterGroup", "Get-WinEvent -LogName System -MaxEvents 3"]); h.ok("not running" in o and "1177" in o, "NODE02: quorum lost (1177)", o)
    h.js("App.net.powerOn(__T.dev('NODE01').id), App.net.recompute(), 1")
    o = h.run("NODE02", ["Get-ClusterQuorum", "Set-ClusterQuorum -DiskWitness \"Cluster Disk 1\"", "Get-ClusterQuorum"]); h.ok("MINATO-CL Cluster Disk 1" in o, "fix: NODE01 back, disk witness set", o)
    h.js("App.net.powerOff(__T.dev('NODE01').id), App.net.recompute(), 1")
    o = h.run("PC01", ["Get-Content \\\\FS-CL\\Data\\report.txt"]); h.ok("Q3 report" in o, "NODE01 lost again: FS-CL keeps running on NODE02", o)


@t
def tts135_2(h):
    h.run("NODE01", ["logon MINATO\\Administrator"], ["P@ssw0rd"])
    o = h.run("NODE01", ["Move-ClusterGroup -Name FS-CL -Node NODE02", "Get-ClusterGroup"]); h.ok("FS-CL             NODE01    Online" in o, "move to NODE02 fails, FS-CL stays on NODE01", o)
    o = h.run("NODE02", ["Get-IscsiSession", "Get-IscsiTarget"]); h.ok("False" in o.split("Get-IscsiTarget")[1] or "IsConnected" in o, "NODE02 has no iSCSI session", o)
    h.run("NODE02", ["Connect-IscsiTarget -NodeAddress %s -IsPersistent $true" % TGT])
    o = h.run("NODE01", ["Move-ClusterGroup -Name FS-CL -Node NODE02", "Get-ClusterGroup"]); h.ok("FS-CL             NODE02    Online" in o, "fix (persistent session): FS-CL moves to NODE02", o)


# ---------------- 136 メール・プロキシ（127）
@t
def tts136_1(h):
    o = h.run("APP01", ["mailq"]); h.ok("partner@example.net" in o and "Relay access denied" in o, "APP01 queue: relay denied", o)
    o = h.run("MAIL01", ["postconf mynetworks", "grep 'NOQUEUE: reject' /var/log/maillog | tail -1"]); h.ok("10.127.20.0/24" in o and "Relay access denied" in o, "mynetworks lacks the server segment", o)
    h.run("MAIL01", ["postconf -e 'mynetworks = 127.0.0.0/8, 10.127.10.0/24'", "postfix reload"])
    h.run("APP01", ["postqueue -f"])
    o = h.run("APP01", ["mailq"]); o2 = h.run("EXT01", ["grep Subject /var/spool/mail/partner"]); h.ok("Mail queue is empty" in o and "Order 124" in o2, "fix (mynetworks back, postqueue -f): delivered", o + o2)


@t
def tts136_2(h):
    o = h.run("PC01", ["Invoke-WebRequest -Uri http://www.example.com/ -UseBasicParsing -Proxy http://proxy01.minato.local:3128"]); h.ok("Unable to determine IP address" in o or "ERR_DNS_FAIL" in o or "503" in o, "proxy: DNS failure", o)
    o = h.run("PROXY01", ["cat /etc/resolv.conf", "dig www.example.com +short; echo rc=$?"]); h.ok("10.127.10.54" in o, "resolver points at .54", o)
    h.run("PROXY01", ["nmcli con mod eth0 ipv4.dns 10.127.10.53", "nmcli con up eth0", "squid -k reconfigure"])
    o = h.run("PC01", ["(Invoke-WebRequest -Uri http://www.example.com/ -UseBasicParsing -Proxy http://proxy01.minato.local:3128).StatusCode"]); h.ok("\n200" in o, "fix (DNS back to .53): the web works", o)


# ---------------- 137 Pacemaker（128）
@t
def tts137_1(h):
    h.run("NODE1", ["pcs node standby node1.minato.local"])
    o = h.run("CL01", ["curl -s -m 3 http://www.minato.local/; echo rc=$?"]); h.ok("served by" not in o, "standby node1: the web stops", o)
    o = h.run("NODE1", ["pcs status resources", "pcs constraint"]); h.ok("Stopped" in o and "cli-ban-webgroup-on-node2.minato.local" in o, "a leftover ban keeps webgroup off node2", o)
    h.run("NODE1", ["pcs resource clear webgroup"])
    o = h.run("CL01", ["curl -s http://www.minato.local/"]); h.ok("served by node2" in o, "fix (pcs resource clear): node2 serves", o)
    h.run("NODE1", ["pcs node unstandby node1.minato.local"])


@t
def tts137_2(h):
    h.run("NODE1", ["pcs node standby node1.minato.local"])
    o = h.run("CL01", ["curl -s -m 3 http://www.minato.local/; echo rc=$?"]); h.ok("served by" not in o, "standby node1: the web stops", o)
    o = h.run("NODE1", ["pcs status"]); h.ok("Failed to access httpd status page." in o and "node2.minato.local" in o, "WEB fails on node2 (server-status)", o)
    h.run("NODE2", ["cat > /etc/httpd/conf.d/status.conf <<'EOF'", "<Location /server-status>", "    SetHandler server-status", "    Require local", "</Location>", "EOF"])
    h.run("NODE1", ["pcs resource cleanup WEB"])
    o = h.run("CL01", ["curl -s http://www.minato.local/"]); h.ok("served by node2" in o, "fix (status.conf + cleanup): node2 serves", o)


# ---------------- 138 3 層（129）
@t
def tts138_1(h):
    o = h.run("CL01", ["curl -s http://www.minato.local/order/"]); h.ok("(Permission denied)" in o, "500 Permission denied", o)
    o = h.run("APP01", ["ls -l /etc/minato/app.properties", "ps -eo user,comm | grep java"]); h.ok(re.search(r"-rw-------\. 1 root +root", o) and "tomcat java" in o, "only root can read the file; tomcat runs as tomcat", o)
    h.run("APP01", ["chown root:tomcat /etc/minato/app.properties", "chmod 640 /etc/minato/app.properties"])
    o = h.run("CL01", ["curl -s http://www.minato.local/order/"]); h.ok("orders:" in o, "fix (root:tomcat 640): works", o)


@t
def tts138_2(h):
    o = h.run("CL01", ["curl -s http://www.minato.local/order/"]); h.ok("password authentication failed" in o, "500 password authentication failed", o)
    h.run("APP01", ["sed -i 's/App#Db2026/App#Db2027/' /etc/minato/app.properties", "systemctl restart tomcat"])
    o = h.run("CL01", ["curl -s http://www.minato.local/order/"]); h.ok("orders:" in o, "fix (new password in app.properties): works", o)


@t
def tts138_3(h):
    o = h.run("CL01", ["curl -s -o /dev/null -w '%{http_code}\\n' http://www.minato.local/order/"]); h.ok("503" in o, "503", o)
    o = h.run("APP01", ["curl -s http://localhost:8080/minato-order/"]); h.ok("orders:" in o, "Tomcat works", o)
    o = h.run("WEB01", ["getsebool httpd_can_network_connect", "grep denied /var/log/audit/audit.log | tail -1"]); h.ok("--> off" in o and "name_connect" in o, "SELinux denies the connection", o)
    h.run("WEB01", ["setsebool -P httpd_can_network_connect 1"])
    o = h.run("CL01", ["curl -s http://www.minato.local/order/"]); h.ok("orders:" in o, "fix (setsebool): works", o)


def main():
    ids = sys.argv[1:] or list(T)
    h = H()
    cons = []
    h.pg.on("console", lambda m: cons.append(m.text) if m.type == "error" else None)
    for i in ids:
        print("==", i)
        n = len(cons)
        h.tpl(i)
        h.pg.evaluate("()=>__T.ev('TS_SV3_Q.then(function(){ App.net.recompute(); return 1; })')")
        h.js("__T.sh={},1")
        h.ok(len(cons) == n, i + ": template opens without console errors", "\n".join(cons[n:]))
        T[i](h)
    h.done()


if __name__ == "__main__":
    main()
