"""変更課題：サーバー（87〜92・107・121〜129）。完成形は tsSvBase・tsSv2Base・tsSv3Base。出力は out/henkou/<お題>.txt"""
import sys, os, re, time; sys.path.insert(0, '.')
from ftlib import *
ALL = [87, 88, 89, 90, 91, 92, 107, 121, 122, 123, 124, 125, 126, 127, 128, 129]
nos = [int(x) for x in sys.argv[1:]] or ALL
OUTD = "/home/claude/lab/out/henkou"; os.makedirs(OUTD, exist_ok=True)
def base(no):
    return 'tsSvBase' if no <= 92 else ('tsSv2Base' if no <= 113 else 'tsSv3Base')
for no in nos:
    h = H(); open_snap(h, base(no), str(no)); R = h.run
    log = []; ok = False
    if no == 87:
        o = R('WEB01', ['sudo vgs vgdata', 'df -h /srv/www', 'sudo lvextend -r -L 8G /dev/vgdata/lvweb', 'sudo lvs vgdata', 'df -h /srv/www', 'curl -s http://localhost:8088/ | head -2'])
        log += [o]; ok = re.search(r'/srv/www\s*$', o, re.M) is not None and '8.0G' in o.split('lvextend')[-1]
    if no == 88:
        o = R('INF01', ["sed -i 's/2026111202 ; serial/2026111203 ; serial/' /var/named/minato.example.zone",
                        "cat >> /var/named/minato.example.zone <<'EOF'", "@       IN MX   10 mail", "mail    IN A    10.88.10.25", "EOF",
                        'named-checkzone minato.example /var/named/minato.example.zone', 'rndc reload', 'dig +short @10.88.10.5 MX minato.example', 'dig +short @10.88.10.5 mail.minato.example'])
        time.sleep(3)
        o2 = R('INF02', ['dig +short @10.88.10.6 MX minato.example', 'dig +short @10.88.10.6 mail.minato.example', 'dig @10.88.10.6 minato.example SOA +short'])
        o3 = R('APP01', ['dig +short MX minato.example'])
        log += [o, o2, o3]; ok = '10 mail.minato.example.' in o2 and '10.88.10.25' in o2 and '2026111203' in o2
    if no == 89:
        o = R('DB01', ["mysql -u root -p'Db#Root2026' -e \"GRANT DELETE ON shopdb.* TO 'shopapp'@'10.89.20.11'; SHOW GRANTS FOR 'shopapp'@'10.89.20.11';\""])
        o2 = R('AP01', ["mysql -h 10.89.30.11 -u shopapp -p'Shop#App26' shopdb -e 'DELETE FROM products WHERE id=3; SELECT * FROM products;'",
                        "mysql -h 10.89.30.11 -u shopapp -p'Shop#App26' shopdb -e 'DROP TABLE products'"])
        log += [o, o2]; ok = 'DELETE' in o and 'DROP command denied' in o2
    if no == 90:
        NP = "sed -i 's/^    virtual_router_id 90/    nopreempt\\n    virtual_router_id 90/' /etc/keepalived/keepalived.conf"
        NW = "sed -i '/^    weight -20/d' /etc/keepalived/keepalived.conf"
        o = R('LB02', [NP, NW, 'grep -n -A6 "vrrp_script" /etc/keepalived/keepalived.conf', 'grep -n -A4 "vrrp_instance" /etc/keepalived/keepalived.conf', 'systemctl restart keepalived'])
        o1 = R('LB01', ["sed -i 's/^    state MASTER/    state BACKUP/' /etc/keepalived/keepalived.conf", NP, NW, 'cat /etc/keepalived/keepalived.conf', 'grep -n -A5 "vrrp_instance" /etc/keepalived/keepalived.conf', 'systemctl restart keepalived'])
        time.sleep(5)
        o2 = R('LB01', ['systemctl stop haproxy']); time.sleep(6)
        o3 = R('LB01', ['ip -4 -br addr show eth0', 'journalctl -u keepalived | tail -3']) + R('LB02', ['ip -4 -br addr show eth0'])
        o4 = R('LB01', ['systemctl start haproxy']); time.sleep(8)
        o5 = R('LB01', ['ip -4 -br addr show eth0', 'journalctl -u keepalived | tail -3']) + R('LB02', ['ip -4 -br addr show eth0'])
        o6 = R('CL01', ['curl -s http://www.minato.example/', 'curl -s http://www.minato.example/'])
        log += [o, o1, o2, o3, o4, o5, o6]
        ok = '10.90.10.100' in o3.split('[root@lb02')[-1] and '10.90.10.100' not in o5.split('[root@lb02')[0] and '10.90.10.100' in o5.split('[root@lb02')[-1] and 'served by' in o6
    if no == 91:
        o = R('DC01', ["New-ADUser -Name suzuki -SamAccountName suzuki -UserPrincipalName suzuki@corp.minato.example -Path 'OU=Staff,OU=Tokyo,DC=corp,DC=minato,DC=example' -AccountPassword (ConvertTo-SecureString 'Minato#2026' -AsPlainText -Force) -Enabled $true",
                       "Add-ADGroupMember -Identity GG-Sales -Members suzuki",
                       "Disable-ADAccount -Identity tanaka",
                       "Get-ADUser -Filter * -SearchBase 'OU=Staff,OU=Tokyo,DC=corp,DC=minato,DC=example' | Select-Object SamAccountName,Enabled",
                       "Get-ADGroupMember GG-Sales | Select-Object SamAccountName"])
        log += [o]; ok = re.search(r'tanaka\s+False', o) is not None and o.split('Get-ADGroupMember')[-1].count('suzuki') >= 1 and 'Cannot find' not in o
    if no == 92:
        o = R('DC01', ["New-ADGroup -Name DL-FS01-Sales-R -GroupScope DomainLocal -Path 'OU=Tokyo,DC=corp,DC=minato,DC=example'", "Add-ADGroupMember -Identity DL-FS01-Sales-R -Members GG-IT",
                       "Get-ADGroupMember DL-FS01-Sales-R | Select-Object Name"])
        o1 = R('FS01', ['icacls E:\\Shares\\Sales /grant "MINATO\\DL-FS01-Sales-R:(OI)(CI)RX"', 'icacls E:\\Shares\\Sales'])
        o2 = R('PC02', ['net use S: \\\\FS01\\Sales', 'dir S:\\', 'net use S: /delete', 'klist purge', 'net use S: \\\\FS01\\Sales', 'Get-Content S:\\report.txt', 'New-Item -Path S:\\ -Name it-test.txt -ItemType File -Value "from sato"'])
        log += [o, o1, o2]; ok = 'DL-FS01-Sales-R' in o1 and 'Q3 sales' in o2 and "Access to the path 'S:\\it-test.txt' is denied" in o2
    if no == 107:
        o = R('UBU01', ['sudo useradd -m -s /bin/bash -G webadmin taro', 'id taro', "sudo -u taro bash -c 'echo update > /var/www/corp/news.html'", 'ls -l /var/www/corp/news.html', 'sudo -l -U taro'])
        o2 = R('CL01', ['curl -s http://10.107.10.21/news.html'])
        log += [o, o2]; ok = 'webadmin' in o and 'update' in o2
    if no == 121:
        o = R('FS01', ['groupadd it', 'usermod -aG it sato', 'id sato', 'mkdir -p /srv/samba/it', 'chgrp it /srv/samba/it', 'chmod 2770 /srv/samba/it',
                       "cat >> /etc/samba/smb.conf <<'EOF'", '[it]', '    path = /srv/samba/it', '    valid users = @it', '    writable = yes', '    create mask = 0660', '    directory mask = 2770', 'EOF',
                       "semanage fcontext -a -t samba_share_t '/srv/samba/it(/.*)?'", 'restorecon -Rv /srv/samba/it', 'testparm -s 2>/dev/null | grep -A5 "\\[it\\]"', 'systemctl reload smb'])
        o2 = R('WEB01', ["smbclient //10.121.10.10/it -U sato%Sato#121 -c 'put /etc/hostname it.txt; ls'", "smbclient //10.121.10.10/it -U tanaka%Tanaka#121 -c 'ls'"])
        log += [o, o2]; ok = 'it.txt' in o2 and 'NT_STATUS_ACCESS_DENIED' in o2
    if no == 122:
        o = R('DC01', ["New-ADGroup -Name Linux-Ops -GroupScope Global", "Add-ADGroupMember -Identity Linux-Ops -Members suzuki", "Get-ADGroupMember Linux-Ops | Select-Object SamAccountName"])
        o1 = R('APP01', ['realm permit -g Linux-Ops@minato.local', 'realm list | grep permitted', 'id suzuki@minato.local'])
        o2 = R('OPS01', ['ssh -o StrictHostKeyChecking=no suzuki@minato.local@app01.minato.local', 'hostname', 'id -un', 'pwd', 'exit'], ['Mk#Pass2026'])
        log += [o, o1, o2]; ok = 'linux-ops@minato.local' in o1.lower() and 'linux-ops' in o1.split('id suzuki')[-1].lower() and 'app01' in o2.split('id -un')[-1]
    if no == 123:
        o = R('APP01', ["sed -i 's/rotate 14/rotate 30/' /etc/logrotate.d/minato", 'cat /etc/logrotate.d/minato', 'logrotate -d /etc/logrotate.d/minato 2>&1 | head -5',
                        "sed -i 's#^OnCalendar=\\*:0/10#OnCalendar=*:0/5#; s/every 10 minutes/every 5 minutes/' /etc/systemd/system/check-disk.timer", 'cat /etc/systemd/system/check-disk.timer', 'systemctl daemon-reload', 'systemctl restart check-disk.timer', 'systemctl list-timers check-disk.timer'])
        log += [o]; ok = 'rotate 30' in o and 'OnCalendar=*:0/5' in o
    if no == 124:
        o = R('DB01', ['dnf versionlock list', 'rpm -q mariadb-server', 'dnf versionlock delete mariadb-server mariadb', 'dnf versionlock list', 'dnf -y update mariadb-server mariadb', 'rpm -q mariadb-server', 'systemctl restart mariadb', 'systemctl is-active mariadb'])
        log += [o]; ok = '\nactive' in o
    if no == 125:
        o = R('WEB01', ['Get-WebBinding -Name intranet', 'Remove-WebBinding -Name intranet -Protocol http -Port 80 -HostHeader www.minato.local', 'Get-WebBinding -Name intranet', 'Get-Website'])
        o1 = R('LNX01', ["curl -s http://www.minato.local/ | head -3"])
        o2 = R('WEB01', ["Stop-Website -Name 'Default Web Site'", 'Get-Website'])
        o3 = R('LNX01', ["curl -s -o /dev/null -w '%{http_code}\\n' http://www.minato.local/; echo rc=$?", "curl -s --ntlm -u 'MINATO\\tanaka:Mk#Pass2026' https://www.minato.local/ | head -3"])
        log += [o, o1, o2, o3]; ok = 'rc=7' in o3 and 'https' in o.split('Remove-WebBinding')[-1]
    if no == 126:
        o = R('NODE01', ["New-Item -Path E:\\Shares\\Archive -ItemType Directory", "Set-Content -Path E:\\Shares\\Archive\\2025-report.txt -Value 'FY2025 report'",
                         "New-SmbShare -Name Archive -Path E:\\Shares\\Archive -ScopeName FS-CL -FullAccess 'MINATO\\Domain Admins' -ReadAccess 'MINATO\\Domain Users'",
                         "Get-SmbShareAccess -Name Archive"])
        o2 = R('PC01', ["Get-Content \\\\FS-CL\\Archive\\2025-report.txt", "Set-Content -Path \\\\FS-CL\\Archive\\memo.txt -Value 'from tanaka'", "Set-Content -Path \\\\FS-CL\\Data\\memo.txt -Value 'from tanaka'", "Get-Content \\\\FS-CL\\Data\\memo.txt"])
        log += [o, o2]; ok = 'FY2025 report' in o2 and o2.count('denied') >= 1 and o2.rstrip().endswith('from tanaka')
    if no == 127:
        o = R('MAIL01', ['useradd ops2', "sed -i 's/^admin:.*/admin:\\t\\tops1, ops2/' /etc/aliases", 'grep ^admin /etc/aliases', 'newaliases'])
        o1 = R('APP01', ["echo 'disk full on app01' | mail -s 'alert test' admin@minato.local"])
        time.sleep(2)
        o2 = R('MAIL01', ['ls /home/ops1/Maildir/new /home/ops2/Maildir/new', 'grep -h Subject /home/ops2/Maildir/new/*'])
        log += [o, o1, o2]; ok = 'alert test' in o2
    if no == 128:
        o = R('NODE1', ['pcs constraint location webgroup prefers node1.minato.local=100', 'pcs constraint', 'pcs node standby node1.minato.local', 'pcs status | grep -E "VIP|WEB"', 'pcs node unstandby node1.minato.local', 'pcs status | grep -E "VIP|WEB"'])
        log += [o]; ok = 'score=100' in o and 'Started node2' in o and o.split('unstandby')[-1].count('Started node1') >= 2
    if no == 129:
        o = R('DB01', ["sudo -u postgres psql -c \"ALTER ROLE app PASSWORD 'Minato#App2027'\""])
        o1 = R('CL01', ["curl -s http://www.minato.local/order/ | head -5"])
        o2 = R('APP01', ["sed -i 's/^db.password=.*/db.password=Minato#App2027/' /etc/minato/app.properties", 'grep db.password /etc/minato/app.properties', 'ls -l /etc/minato/app.properties', 'systemctl restart tomcat'])
        o3 = R('CL01', ["curl -s http://www.minato.local/order/ | head -8"])
        log += [o, o1, o2, o3]; ok = 'ALTER ROLE' in o and 'Minato#App2027' in o2
    print(no, 'OK' if ok else 'NG')
    open(os.path.join(OUTD, '%d.txt' % no), 'w', encoding='utf8').write('\n\n=====\n\n'.join(log))
