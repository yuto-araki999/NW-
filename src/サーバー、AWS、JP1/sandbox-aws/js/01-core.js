// ===== 共通ユーティリティとラボ定義 =====
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));
const ip2n = (ip) => ip.split(".").reduce((a, b) => a * 256 + +b, 0);
const validIp = (s) => /^\d{1,3}(\.\d{1,3}){3}$/.test(s || "") && s.split(".").every((x) => +x <= 255);
const maskOf = (p) => (p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);
const inNet = (ip, net, p) => validIp(ip) && validIp(net) && ((ip2n(ip) & maskOf(p)) >>> 0) === ((ip2n(net) & maskOf(p)) >>> 0);
const mask2pfx = (m) => { if (!validIp(m)) return -1; const b = ip2n(m).toString(2).padStart(32, "0"); return /^1*0*$/.test(b) ? b.indexOf("0") === -1 ? 32 : b.indexOf("0") : -1; };
const gib = (n) => (n >= 1024 ? (n / 1024).toFixed(n % 1024 ? 1 : 0) + "T" : n >= 1 ? Math.round(n * 10) / 10 + "G" : n * 1024 >= 1 ? Math.round(n * 1024) + "M" : Math.max(4, Math.round(n * 1048576)) + "K");
const rnd = (() => { let s = 12345; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const hex = (n) => Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(rnd() * 16)]).join("");
const uuid = () => `${hex(8)}-${hex(4)}-${hex(4)}-${hex(4)}-${hex(12)}`;

// パッケージ
const PKG = {
  "openssh-server": "8.7p1-8.amzn2023.0.15", "openssh-clients": "8.7p1-8.amzn2023.0.15", chrony: "4.6-1.amzn2023.0.1", sudo: "1.9.15-1.p5.amzn2023.0.2", "vim-minimal": "9.1.1500-1.amzn2023.0.1", xfsprogs: "5.18.0-2.amzn2023.0.3", "cloud-init": "22.2.2-1.amzn2023.1.21", "amazon-ssm-agent": "3.3.3050.0-1.amzn2023", "awscli-2": "2.27.31-1.amzn2023.0.1", "systemd-networkd": "252.23-2.amzn2023", "ec2-utils": "2.2.0-1.amzn2023.0.2", "policycoreutils": "3.4-6.amzn2023.0.2", tar: "1.34-1.amzn2023.0.4", dnf: "4.14.0-1.amzn2023.0.6",
  httpd: "2.4.65-1.amzn2023.0.1", mod_ssl: "2.4.65-1.amzn2023.0.1", nginx: "1.28.0-1.amzn2023.0.2", "mariadb105-server": "10.5.29-1.amzn2023.0.1", mariadb105: "10.5.29-1.amzn2023.0.1", "php8.4": "8.4.13-1.amzn2023.0.1", "php8.4-mysqlnd": "8.4.13-1.amzn2023.0.1", "vim-enhanced": "9.1.1500-1.amzn2023.0.1", "bind-utils": "9.18.33-1.amzn2023.0.1", "nmap-ncat": "7.93-1.amzn2023.0.2", "stress-ng": "0.13.00-1.amzn2023.0.2", "amazon-cloudwatch-agent": "1.300057.1-1.amzn2023", git: "2.50.1-1.amzn2023.0.1", docker: "25.0.8-1.amzn2023.0.5", "policycoreutils-python-utils": "3.4-6.amzn2023.0.2", "cloud-utils-growpart": "0.31-8.amzn2023.0.2", "dnf-utils": "4.3.0-13.amzn2023.0.4", "net-tools": "2.0-0.62.20160912git.amzn2023.0.2", htop: "3.2.1-2.amzn2023.0.3",
};
const BASE_PKGS = ["openssh-server", "openssh-clients", "chrony", "sudo", "vim-minimal", "xfsprogs", "cloud-init", "amazon-ssm-agent", "awscli-2", "systemd-networkd", "ec2-utils", "policycoreutils", "tar", "dnf"];
const PKG_PROVIDES = { mysql: "mariadb105", mariadb: "mariadb105", vim: "vim-enhanced", semanage: "policycoreutils-python-utils", growpart: "cloud-utils-growpart", dig: "bind-utils", nslookup: "bind-utils", nc: "nmap-ncat", "stress-ng": "stress-ng", ifconfig: "net-tools", netstat: "net-tools", needs_restarting: "dnf-utils", git: "git", docker: "docker", htop: "htop", nmcli: "NetworkManager", "firewall-cmd": "firewalld" };

// サービス
const SVC = {
  sshd: { pkg: "openssh-server", tcp: [22], desc: "OpenSSH server daemon", proc: "/usr/sbin/sshd -D" },
  chronyd: { pkg: "chrony", udp: [323], desc: "NTP client/server", proc: "/usr/sbin/chronyd -F 2" },
  firewalld: { pkg: "firewalld", desc: "firewalld - dynamic firewall daemon", proc: "/usr/bin/python3 -s /usr/sbin/firewalld --nofork --nopid" },
  NetworkManager: { pkg: "NetworkManager", desc: "Network Manager", proc: "/usr/sbin/NetworkManager --no-daemon" },
  rsyslog: { pkg: "rsyslog", desc: "System Logging Service", proc: "/usr/sbin/rsyslogd -n" },
  crond: { pkg: "cronie", desc: "Command Scheduler", proc: "/usr/sbin/crond -n" },
  kdump: { pkg: "kexec-tools", desc: "Crash recovery kernel arming", proc: null },
  httpd: { pkg: "httpd", tcp: [80], desc: "The Apache HTTP Server", proc: "/usr/sbin/httpd -DFOREGROUND", user: "apache" },
  nginx: { pkg: "nginx", tcp: [80], desc: "The nginx HTTP and reverse proxy server", proc: "nginx: master process /usr/sbin/nginx" },
  mariadb: { pkg: "mariadb105-server", tcp: [3306], desc: "MariaDB 10.5 database server", proc: "/usr/libexec/mariadbd --basedir=/usr", user: "mysql" },
  keepalived: { pkg: "keepalived", desc: "LVS and VRRP High Availability Monitor", proc: "/usr/sbin/keepalived --dont-fork -D" },
  "amazon-ssm-agent": { pkg: "amazon-ssm-agent", desc: "amazon-ssm-agent", proc: "/usr/bin/amazon-ssm-agent" },
  "amazon-cloudwatch-agent": { pkg: "amazon-cloudwatch-agent", desc: "Amazon CloudWatch Agent", proc: "/opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent" },
  "systemd-networkd": { pkg: "systemd-networkd", desc: "Network Configuration", proc: "/usr/lib/systemd/systemd-networkd" },
  "systemd-resolved": { pkg: "systemd-networkd", desc: "Network Name Resolution", proc: "/usr/lib/systemd/systemd-resolved" },
  docker: { pkg: "docker", desc: "Docker Application Container Engine", proc: "/usr/bin/dockerd -H fd://" },
  appd: { pkg: null, desc: "Sample business application", proc: "/opt/app/bin/appd --log /var/log/app/debug.log" },
};
const FW_SVC = { ssh: [22], http: [80], https: [443], mysql: [3306], cockpit: [9090], "dhcpv6-client": [], ntp: [], "zabbix-agent": [10050] };

const SSHD_KEYS = ["include", "port", "listenaddress", "permitrootlogin", "passwordauthentication", "pubkeyauthentication", "authorizedkeysfile", "challengeresponseauthentication", "kbdinteractiveauthentication", "gssapiauthentication", "gssapicleanupcredentials", "usepam", "x11forwarding", "printmotd", "syslogfacility", "loglevel", "subsystem", "hostkey", "maxauthtries", "permitemptypasswords", "clientaliveinterval", "clientalivecountmax", "allowusers", "allowgroups", "denyusers", "acceptenv", "banner", "usedns", "logingracetime", "maxsessions", "allowtcpforwarding", "protocol"];
