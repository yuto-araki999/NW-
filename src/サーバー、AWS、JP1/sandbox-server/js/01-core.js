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

// ラボのネットワーク（物理スイッチのVLANと、常に存在する機器）
const LAB = {
  vlans: { 10: ["192.168.10.0", 24], 20: ["192.168.20.0", 24], 97: ["192.168.97.0", 24], 98: ["192.168.98.0", 24], 99: ["192.168.99.0", 24] },
  infra: {
    "192.168.10.1": { vlan: 10, name: "gw-vlan10" }, "192.168.20.1": { vlan: 20, name: "gw-vlan20" },
    "192.168.97.1": { vlan: 97, name: "gw-vlan97" }, "192.168.98.1": { vlan: 98, name: "gw-vlan98" }, "192.168.99.1": { vlan: 99, name: "gw-vlan99" },
    "192.168.10.53": { vlan: 10, name: "dns1.lab.local", dns: true }, "192.168.10.54": { vlan: 10, name: "dns2.lab.local", dns: true },
    "192.168.10.123": { vlan: 10, name: "ntp1.lab.local", ntp: true },
    "192.168.10.100": { vlan: 10, name: "client-pc" },
    "192.168.97.10": { vlan: 97, name: "storage01（iSCSI）" },
  },
  dns: { "dns1.lab.local": "192.168.10.53", "dns2.lab.local": "192.168.10.54", "ntp1.lab.local": "192.168.10.123", "client-pc.lab.local": "192.168.10.100", "tky-web01.lab.local": "192.168.10.11", "db01.lab.local": "192.168.20.31", "esx01.lab.local": "192.168.99.21", "bmc-web01.lab.local": "192.168.99.11", "storage01.lab.local": "192.168.97.10", "dl.rockylinux.org": "repo", "mirrors.rockylinux.org": "repo" },
};
const vlanOfIp = (ip) => { for (const [v, [n, p]] of Object.entries(LAB.vlans)) if (inNet(ip, n, p)) return +v; return null; };

// パッケージ
const PKG = {
  "openssh-server": "8.7p1-38.el9", chrony: "4.5-1.el9", firewalld: "1.3.4-1.el9", NetworkManager: "1.46.0-8.el9", rsyslog: "8.2310.0-4.el9", lvm2: "2.03.23-2.el9", xfsprogs: "6.4.0-2.el9", sudo: "1.9.5p2-10.el9", "vim-minimal": "8.2.2637-20.el9", cronie: "1.5.7-10.el9", "kexec-tools": "2.0.27-8.el9", "policycoreutils": "3.6-2.1.el9", "openssh-clients": "8.7p1-38.el9", tar: "1.34-6.el9",
  httpd: "2.4.57-11.el9", mod_ssl: "2.4.57-11.el9", nginx: "1.20.1-16.el9", "mariadb-server": "10.5.22-1.el9", mariadb: "10.5.22-1.el9", php: "8.0.30-1.el9", "php-mysqlnd": "8.0.30-1.el9", "vim-enhanced": "8.2.2637-20.el9", "bash-completion": "2.11-5.el9", keepalived: "2.2.8-3.el9", "cloud-utils-growpart": "0.33-1.el9", "policycoreutils-python-utils": "3.6-2.1.el9", "bind-utils": "9.16.23-18.el9", "net-tools": "2.0-0.64.el9", podman: "4.9.4-10.el9", "dnf-utils": "4.3.0-13.el9", cockpit: "311.2-1.el9", "open-vm-tools": "12.3.5-2.el9",
};
const BASE_PKGS = ["openssh-server", "openssh-clients", "chrony", "firewalld", "NetworkManager", "rsyslog", "lvm2", "xfsprogs", "sudo", "vim-minimal", "cronie", "kexec-tools", "policycoreutils", "tar"];
const PKG_PROVIDES = { mysql: "mariadb", mariadb: "mariadb", vim: "vim-enhanced", semanage: "policycoreutils-python-utils", growpart: "cloud-utils-growpart", dig: "bind-utils", nslookup: "bind-utils", ifconfig: "net-tools", needs_restarting: "dnf-utils" };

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
  mariadb: { pkg: "mariadb-server", tcp: [3306], desc: "MariaDB 10.5 database server", proc: "/usr/libexec/mariadbd --basedir=/usr", user: "mysql" },
  keepalived: { pkg: "keepalived", desc: "LVS and VRRP High Availability Monitor", proc: "/usr/sbin/keepalived --dont-fork -D" },
  appd: { pkg: null, desc: "Sample business application", proc: "/opt/app/bin/appd --log /var/log/app/debug.log" },
};
const FW_SVC = { ssh: [22], http: [80], https: [443], mysql: [3306], cockpit: [9090], "dhcpv6-client": [], ntp: [], "zabbix-agent": [10050] };

const SSHD_KEYS = ["include", "port", "listenaddress", "permitrootlogin", "passwordauthentication", "pubkeyauthentication", "authorizedkeysfile", "challengeresponseauthentication", "kbdinteractiveauthentication", "gssapiauthentication", "gssapicleanupcredentials", "usepam", "x11forwarding", "printmotd", "syslogfacility", "loglevel", "subsystem", "hostkey", "maxauthtries", "permitemptypasswords", "clientaliveinterval", "clientalivecountmax", "allowusers", "allowgroups", "denyusers", "acceptenv", "banner", "usedns", "logingracetime", "maxsessions", "allowtcpforwarding", "protocol"];
