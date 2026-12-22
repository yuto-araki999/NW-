// ===== 共通ユーティリティとラボ定義 =====
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));
const ip2n = (ip) => ip.split(".").reduce((a, b) => a * 256 + +b, 0);
const n2ip = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");
const validIp = (s) => /^\d{1,3}(\.\d{1,3}){3}$/.test(s || "") && s.split(".").every((x) => +x <= 255);
const maskOf = (p) => (p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);
const inNet = (ip, net, p) => validIp(ip) && validIp(net) && ((ip2n(ip) & maskOf(p)) >>> 0) === ((ip2n(net) & maskOf(p)) >>> 0);
const pfx2mask = (p) => n2ip(maskOf(p));
const mask2pfx = (m) => { if (!validIp(m)) return -1; const b = ip2n(m).toString(2).padStart(32, "0"); return /^1*0*$/.test(b) ? (b.indexOf("0") === -1 ? 32 : b.indexOf("0")) : -1; };
const netOf = (ip, p) => n2ip((ip2n(ip) & maskOf(p)) >>> 0);
const rnd = (() => { let s = 20261222; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const hex = (n) => Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(rnd() * 16)]).join("");
const guidStr = () => `${hex(8)}-${hex(4)}-4${hex(3)}-${"89ab"[Math.floor(rnd() * 4)]}${hex(3)}-${hex(12)}`;
const pad2 = (n) => String(n).padStart(2, "0");
const DAYJ = ["日", "月", "火", "水", "木", "金", "土"];
function jst(ms) { const d = new Date(ms + 9 * 3600e3); return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds(), wd: d.getUTCDay() }; }
function fmtT(ms, o = {}) { const t = jst(ms); const date = `${t.y}/${pad2(t.mo)}/${pad2(t.d)}`; const tm = `${o.h1 ? t.h : pad2(t.h)}:${pad2(t.mi)}${o.sec === false ? "" : ":" + pad2(t.s)}`; return o.time ? tm : o.date ? date : `${date} ${tm}`; }
const nk = (s) => String(s ?? "").trim().toLowerCase();
function bad(t) { throw new Error(t); }
// 等幅の画面で日本語を 2 文字分として数える
const wcw = (s) => { let w = 0; for (const c of String(s)) w += /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]/.test(c) ? 2 : 1; return w; };
const padW = (s, w) => String(s) + " ".repeat(Math.max(0, w - wcw(s)));

// ---- 演習ラボ（東京本社の 1 拠点） ----
// サーバーは VLAN10、社員の PC は VLAN20。core-sw01（Catalyst 9300）が VLAN 間をルーティングし、
// VLAN20 の SVI には ip helper-address 10.30.10.11 / 10.30.10.12（DHCP リレー）が入っている前提。
const LAB = {
  domain: "corp.example.com", nb: "CORP", ddn: "DC=corp,DC=example,DC=com",
  vlans: { 10: ["10.30.10.0", 24, "10.30.10.1", "サーバー"], 20: ["10.30.20.0", 24, "10.30.20.1", "社員 PC"] },
  ntp: "10.30.10.123", updns: "198.51.100.53", helper: ["10.30.10.11", "10.30.10.12"],
  site: "Default-First-Site-Name",
};
// 外の DNS（プロバイダー相当）が知っている名前。フォワーダー経由でだけ引ける
const EXT_DNS = { "www.example.net": "203.0.113.80", "time.windows.com": "203.0.113.123", "download.example.org": "203.0.113.90" };
// 演習用のパスワード（すべて架空の値。本物の環境では使わない）
const PW = { admin: "Lab-Admin#2026", dsrm: "Dsrm-Lab#2026", local: "Local-Lab#2026", init: "Init-Pass#2026", work: "Work-Pass#2026", adm: "Adm-Lab#2026" };

const MACH = {
  DC01: { kind: "server", os: "Windows Server 2025 Standard", build: "26100", tmp: "WIN-7K2Q9M1R4TD", ip: "10.30.10.11", vlan: 10, mac: "00-15-5D-1E-0A-11", disks: { "C:": 80, "E:": 100 }, role: "1 台目のドメイン コントローラー（DNS・DHCP）" },
  DC02: { kind: "server", os: "Windows Server 2025 Standard", build: "26100", tmp: "WIN-3PL8D6V0HQA", ip: "10.30.10.12", vlan: 10, mac: "00-15-5D-1E-0A-12", disks: { "C:": 80 }, role: "2 台目のドメイン コントローラー（DNS）" },
  FS01: { kind: "server", os: "Windows Server 2025 Standard", build: "26100", tmp: "WIN-9XR4T2M7JCE", ip: "10.30.10.21", vlan: 10, mac: "00-15-5D-1E-0A-21", disks: { "C:": 80, "D:": 500 }, role: "ファイル サーバー（メンバー サーバー）" },
  APP01: { kind: "server", os: "Windows Server 2025 Standard", build: "26100", tmp: "WIN-5HB2N8W3QKL", ip: "10.30.10.31", vlan: 10, mac: "00-15-5D-1E-0A-31", disks: { "C:": 80, "D:": 200 }, role: "業務サーバー（WSUS・証明機関・IIS・NPS）" },
  HV01: { kind: "server", os: "Windows Server 2025 Datacenter", build: "26100", tmp: "WIN-8MC4R6T1ZPA", ip: "10.30.10.41", vlan: 10, mac: "B8-CA-3A-1E-0A-41", disks: { "C:": 120, "D:": 1000 }, role: "Hyper-V ホスト（仮想マシンを動かす物理サーバー）" },
  PC01: { kind: "client", os: "Windows 11 Pro", build: "26200", tmp: "DESKTOP-4F8K2QX", ip: "", vlan: 20, mac: "00-15-5D-1E-14-65", disks: { "C:": 256 }, role: "社員の PC（営業部で使う想定）" },
  PC02: { kind: "client", os: "Windows 11 Pro", build: "26200", tmp: "DESKTOP-J7N3W5B", ip: "", vlan: 20, mac: "00-15-5D-1E-14-66", disks: { "C:": 256 }, role: "社員の PC（経理部で使う想定）" },
};
const SRV_IDS = ["DC01", "DC02", "FS01", "APP01", "HV01"], PC_IDS = ["PC01", "PC02"], ALL_IDS = [...SRV_IDS, ...PC_IDS];

// 役割と機能（Install-WindowsFeature の名前 → 表示名）
const FEAT = {
  "AD-Domain-Services": "Active Directory ドメイン サービス",
  "DNS": "DNS サーバー",
  "DHCP": "DHCP サーバー",
  "FS-FileServer": "ファイル サーバー",
  "GPMC": "グループ ポリシーの管理",
  "RSAT-AD-PowerShell": "Windows PowerShell の Active Directory モジュール",
  "RSAT-ADDS": "AD DS ツール",
  "RSAT-AD-AdminCenter": "Active Directory 管理センター",
  "RSAT-DNS-Server": "DNS サーバー ツール",
  "RSAT-DHCP": "DHCP サーバー ツール",
  "Windows-Server-Backup": "Windows Server バックアップ",
  "FS-DFS-Namespace": "DFS 名前空間",
  "FS-DFS-Replication": "DFS レプリケーション",
  "RSAT-DFS-Mgmt-Con": "DFS 管理ツール",
  "FS-Resource-Manager": "ファイル サーバー リソース マネージャー",
  "RSAT-FSRM-Mgmt": "ファイル サーバー リソース マネージャー ツール",
  "Print-Server": "印刷サーバー",
  "RSAT-Print-Services": "印刷とドキュメント サービス ツール",
  "UpdateServices": "Windows Server Update Services",
  "UpdateServices-RSAT": "Windows Server Update Services ツール",
  "Web-Server": "Web サーバー (IIS)",
  "Web-Mgmt-Console": "IIS 管理コンソール",
  "ADCS-Cert-Authority": "証明機関",
  "RSAT-ADCS": "Active Directory 証明書サービス ツール",
  "NPAS": "ネットワーク ポリシーとアクセス サービス",
  "RSAT-NPAS": "ネットワーク ポリシーとアクセス サービス ツール",
  "Hyper-V": "Hyper-V",
  "RSAT-Hyper-V-Tools": "Hyper-V 管理ツール",
};
const FEAT_TOOLS = { "AD-Domain-Services": ["GPMC", "RSAT-AD-PowerShell", "RSAT-ADDS", "RSAT-AD-AdminCenter"], DNS: ["RSAT-DNS-Server"], DHCP: ["RSAT-DHCP"], "FS-DFS-Namespace": ["RSAT-DFS-Mgmt-Con"], "FS-DFS-Replication": ["RSAT-DFS-Mgmt-Con"], "FS-Resource-Manager": ["RSAT-FSRM-Mgmt"], "Print-Server": ["RSAT-Print-Services"], UpdateServices: ["UpdateServices-RSAT", "Web-Mgmt-Console"], "Web-Server": ["Web-Mgmt-Console"], "ADCS-Cert-Authority": ["RSAT-ADCS"], NPAS: ["RSAT-NPAS"], "Hyper-V": ["RSAT-Hyper-V-Tools"] };
// 役割を入れると、一緒に入る役割（WSUS は IIS の上で動く）
const FEAT_DEPS = { UpdateServices: ["Web-Server"] };
const SVCN = {
  W32Time: "Windows Time", Netlogon: "Netlogon", NTDS: "Active Directory Domain Services", DNS: "DNS Server", Kdc: "Kerberos Key Distribution Center",
  ADWS: "Active Directory Web Services", DFSR: "DFS Replication", DHCPServer: "DHCP Server", LanmanServer: "Server", LanmanWorkstation: "Workstation",
  gpsvc: "Group Policy Client", Dnscache: "DNS Client", mpssvc: "Windows Defender Firewall", wbengine: "Block Level Backup Engine Service",
  Dfs: "DFS Namespace", SrmSvc: "File Server Resource Manager", Spooler: "Print Spooler", WsusService: "WSUS Service", W3SVC: "World Wide Web Publishing Service",
  CertSvc: "Active Directory Certificate Services", IAS: "Network Policy Server", vmms: "Hyper-V Virtual Machine Management", VSS: "Volume Shadow Copy", dot3svc: "Wired AutoConfig", TermService: "Remote Desktop Services",
};
