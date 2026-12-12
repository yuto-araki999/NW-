// ===== Linux マシンのモデル（ファイル・ユーザー・NW・サービス・ストレージ） =====
function defCtx(m, p) {
  for (const r of m.fcontext || []) if (new RegExp("^" + r.re + "$").test(p)) return r.t;
  if (/^\/var\/www(\/|$)/.test(p)) return "httpd_sys_content_t";
  if (/^\/root(\/|$)/.test(p)) return "admin_home_t";
  if (/^\/home(\/|$)/.test(p)) return "user_home_t";
  if (/^\/etc(\/|$)/.test(p)) return "etc_t";
  if (/^\/tmp(\/|$)/.test(p)) return "user_tmp_t";
  if (/^\/var\/log(\/|$)/.test(p)) return "var_log_t";
  if (/^\/var\/lib\/mysql(\/|$)/.test(p)) return "mysqld_db_t";
  return "default_t";
}
function normPath(cwd, p, home) {
  if (!p) return cwd;
  if (p === "~" || p.startsWith("~/")) p = home + p.slice(1);
  const parts = (p.startsWith("/") ? p : cwd + "/" + p).split("/");
  const out = [];
  for (const x of parts) { if (!x || x === ".") continue; if (x === "..") out.pop(); else out.push(x); }
  return "/" + out.join("/");
}
const parentOf = (p) => (p.lastIndexOf("/") <= 0 ? "/" : p.slice(0, p.lastIndexOf("/")));
const baseOf = (p) => p.slice(p.lastIndexOf("/") + 1);

function mkdirp(m, p, owner = "root") {
  const parts = p.split("/").filter(Boolean);
  let cur = "";
  if (!m.fs["/"]) m.fs["/"] = { t: "d", mode: "755", u: "root", g: "root", ctx: "root_t" };
  for (const x of parts) {
    cur += "/" + x;
    if (!m.fs[cur]) m.fs[cur] = { t: "d", mode: "755", u: owner, g: owner, ctx: defCtx(m, cur) };
  }
}
function wfile(m, p, c, o = {}) {
  mkdirp(m, parentOf(p));
  const prev = m.fs[p];
  m.fs[p] = { t: "f", c, mode: o.mode || (prev && prev.mode) || "644", u: o.u || (prev && prev.u) || "root", g: o.g || (prev && prev.g) || "root", ctx: o.ctx || (prev && prev.ctx) || defCtx(m, p) };
  if (o.size) m.fs[p].size = o.size;
}

function newLinux(o) {
  const m = {
    id: o.id, kind: o.kind, hostname: o.hostname || "localhost", fs: {}, cwd: "/root", user: "root", userStack: [], history: [],
    users: { root: { uid: 0, gid: 0, home: "/root", pw: !!o.rootPw, groups: ["root"] } }, groups: { root: 0, wheel: 10, apache: 48, mysql: 27 }, nextUid: 1000,
    nics: o.nics, // {ens1f0:{mac}} リンク状態はラボから計算
    nm: [], ipRun: {}, gwRun: {}, dnsRun: [], bonds: {},
    pkgs: [...BASE_PKGS, ...(o.extraPkgs || [])],
    svc: {}, fw: { perm: { services: ["cockpit", "dhcpv6-client", "ssh"], ports: [], rich: [] } },
    selinux: "enforcing", bools: { httpd_can_network_connect_db: false }, boolsRun: { httpd_can_network_connect_db: false }, fcontext: [],
    tz: o.tz || "America/New_York",
    blk: o.blk, lvm: { pvs: {}, vgs: {}, lvs: {} }, fsys: {}, mounts: [], held: [],
    mysql: null, logs: [], emergency: false, boot: 1, uptimeBase: Date.now(),
    track: {}, sshdCfg: null, chronyCfg: null, keys: {}, loginUser: "root", sudoOk: {},
  };
  m.fw.run = clone(m.fw.perm);
  // 基本ファイル
  ["/bin", "/sbin", "/usr/bin", "/usr/sbin", "/usr/lib/systemd/system", "/etc/systemd/system", "/etc/sysconfig", "/var/log", "/var/lib", "/var/tmp", "/tmp", "/opt", "/srv", "/mnt", "/media", "/home", "/root", "/run", "/dev", "/proc", "/sys", "/boot", "/etc/yum.repos.d", "/etc/ssh/sshd_config.d", "/etc/NetworkManager/system-connections", "/etc/firewalld/zones", "/etc/selinux", "/etc/sudoers.d", "/etc/cron.d"].forEach((d) => mkdirp(m, d));
  m.fs["/tmp"].mode = "1777";
  m.fs["/root"].mode = "550";
  wfile(m, "/etc/hostname", (o.hostname || "localhost") + "\n");
  wfile(m, "/etc/hosts", "127.0.0.1   localhost localhost.localdomain localhost4 localhost4.localdomain4\n::1         localhost localhost.localdomain localhost6 localhost6.localdomain6\n");
  wfile(m, "/etc/os-release", 'NAME="Red Hat Enterprise Linux"\nVERSION="9.4 (Plow)"\nID="rhel"\nID_LIKE="fedora"\nVERSION_ID="9.4"\nPLATFORM_ID="platform:el9"\nPRETTY_NAME="Red Hat Enterprise Linux 9.4 (Plow)"\n');
  wfile(m, "/etc/redhat-release", "Red Hat Enterprise Linux release 9.4 (Plow)\n");
  wfile(m, "/etc/chrony.conf", "# Use public servers from the pool.ntp.org project.\n# Please consider joining the pool (https://www.pool.ntp.org/join.html).\npool 2.rhel.pool.ntp.org iburst\n\n# Use NTP servers from DHCP.\nsourcedir /run/chrony-dhcp\n\n# Record the rate at which the system clock gains/losses time.\ndriftfile /var/lib/chrony/drift\n\n# Allow the system clock to be stepped in the first three updates\nmakestep 1.0 3\n\n# Enable kernel synchronization of the real-time clock (RTC).\nrtcsync\n\n# Specify directory for log files.\nlogdir /var/log/chrony\n");
  wfile(m, "/etc/ssh/sshd_config", "#\t$OpenBSD: sshd_config,v 1.104 2021/07/02 05:11:21 dtucker Exp $\n\n# This is the sshd server system-wide configuration file.  See\n# sshd_config(5) for more information.\n\n# To modify the system-wide sshd configuration, create a  *.conf  file under\n#  /etc/ssh/sshd_config.d/  which will be automatically included below\nInclude /etc/ssh/sshd_config.d/*.conf\n\n#Port 22\n#ListenAddress 0.0.0.0\n\n# Authentication:\n\n#LoginGraceTime 2m\n#PermitRootLogin prohibit-password\n#StrictModes yes\n#MaxAuthTries 6\n#MaxSessions 10\n\n#PubkeyAuthentication yes\n\nAuthorizedKeysFile\t.ssh/authorized_keys\n\n# To disable tunneled clear text passwords, change to no here!\n#PasswordAuthentication yes\n#PermitEmptyPasswords no\n\n#X11Forwarding no\n#PrintMotd yes\n\n# override default of no subsystems\nSubsystem\tsftp\t/usr/libexec/openssh/sftp-server\n", { mode: "600" });
  wfile(m, "/etc/ssh/sshd_config.d/50-redhat.conf", "# This system is following system-wide crypto policy. The changes to\n# crypto properties (Ciphers, MACs, ...) will not have any effect in\n# this or following included files. To override some configuration option,\n# write it before this block or in another file in this directory.\nSyslogFacility AUTHPRIV\nChallengeResponseAuthentication no\nGSSAPIAuthentication yes\nGSSAPICleanupCredentials no\nUsePAM yes\nX11Forwarding yes\nPrintMotd no\n", { mode: "600" });
  if (o.rootSsh) wfile(m, "/etc/ssh/sshd_config.d/01-permitrootlogin.conf", "# This file has been generated by the Anaconda Installer.\n# Allow root to log in using ssh. Remove this file to opt-out.\nPermitRootLogin yes\n", { mode: "600" });
  wfile(m, "/etc/selinux/config", "# This file controls the state of SELinux on the system.\n# SELINUX= can take one of these three values:\n#     enforcing - SELinux security policy is enforced.\n#     permissive - SELinux prints warnings instead of enforcing.\n#     disabled - No SELinux policy is loaded.\nSELINUX=enforcing\n# SELINUXTYPE= can take one of these three values:\nSELINUXTYPE=targeted\n");
  wfile(m, "/etc/sudoers", "## Allows people in group wheel to run all commands\n%wheel\tALL=(ALL)\tALL\n", { mode: "440" });
  wfile(m, "/etc/yum.repos.d/redhat.repo", "[rhel-9-for-x86_64-baseos-rpms]\nname = Red Hat Enterprise Linux 9 for x86_64 - BaseOS (RPMs)\nbaseurl = https://cdn.redhat.com/content/dist/rhel9/$releasever/x86_64/baseos/os\nenabled = 1\ngpgcheck = 1\n\n[rhel-9-for-x86_64-appstream-rpms]\nname = Red Hat Enterprise Linux 9 for x86_64 - AppStream (RPMs)\nbaseurl = https://cdn.redhat.com/content/dist/rhel9/$releasever/x86_64/appstream/os\nenabled = 1\ngpgcheck = 1\n");
  wfile(m, "/etc/default/grub", 'GRUB_TIMEOUT=5\nGRUB_DEFAULT=saved\nGRUB_DISABLE_SUBMENU=true\nGRUB_TERMINAL_OUTPUT="console"\nGRUB_CMDLINE_LINUX="crashkernel=1G-4G:192M,4G-64G:256M,64G-:512M resume=/dev/mapper/rl-swap rd.lvm.lv=rl/root rd.lvm.lv=rl/swap"\n');
  wfile(m, "/etc/crontab", "SHELL=/bin/bash\nPATH=/sbin:/bin:/usr/sbin:/usr/bin\nMAILTO=root\n\n# Example of job definition:\n# .---------------- minute (0 - 59)\n# |  .------------- hour (0 - 23)\n# |  |  .---------- day of month (1 - 31)\n# |  |  |  .------- month (1 - 12) OR jan,feb,mar,apr ...\n# |  |  |  |  .---- day of week (0 - 6) (Sunday=0 or 7)\n# |  |  |  |  |\n# *  *  *  *  * user-name  command to be executed\n");
  wfile(m, "/root/anaconda-ks.cfg", "# Generated by Anaconda 34.25.4.9\n# Use graphical install\ngraphical\n\n%packages\n@^minimal-environment\n%end\n", { mode: "600" });
  wfile(m, "/boot/vmlinuz-5.14.0-427.13.1.el9_4.x86_64", "", { size: 0.013 });
  wfile(m, "/boot/initramfs-5.14.0-427.13.1.el9_4.x86_64.img", "", { size: 0.03 });
  ["sshd", "chronyd", "firewalld", "NetworkManager", "rsyslog", "crond", "kdump"].forEach((s) => (m.svc[s] = { enabled: true, active: false }));
  // ユーザー
  if (o.user && o.user.name) { addUser(m, o.user.name, { admin: o.user.admin, pw: !!o.user.pw }); m.users[o.user.name].pwv = o.user.pw; }
  if (!o.rootPw && o.user && o.user.name) m.loginUser = o.user.name;
  // NIC プロファイル（DHCP）
  for (const n of Object.keys(m.nics)) m.nm.push({ name: n, type: "ethernet", ifname: n, method: "auto", addrs: [], gw: "", dns: [], auto: true, master: null, uuid: uuid() });
  // ディスク
  layoutDisks(m, o.layout || []);
  bootUp(m, true);
  return m;
}
function addUser(m, name, o = {}) {
  const uid = m.nextUid++;
  m.users[name] = { uid, gid: uid, home: "/home/" + name, pw: !!o.pw, groups: [name, ...(o.admin ? ["wheel"] : [])] };
  m.groups[name] = uid;
  mkdirp(m, "/home/" + name, name);
  m.fs["/home/" + name].mode = "700";
  wfile(m, `/home/${name}/.bashrc`, "# .bashrc\n\n# Source global definitions\nif [ -f /etc/bashrc ]; then\n\t. /etc/bashrc\nfi\n", { u: name, g: name });
}
function inGroup(m, u, g) { return u === "root" || (m.users[u] && m.users[u].groups.includes(g)); }

// ---- ストレージ ----
function layoutDisks(m, layout) {
  // layout: [{mnt,size,fs}] を sda に配置（/boot/efi, /boot は通常パーティション、それ以外は LVM rl）
  const sda = m.blk.sda;
  if (!sda || !layout.length) return;
  sda.parts = [];
  let used = 0, idx = 1;
  const plain = layout.filter((p) => p.mnt === "/boot/efi" || p.mnt === "/boot");
  const lvs = layout.filter((p) => !(p.mnt === "/boot/efi" || p.mnt === "/boot"));
  for (const p of plain) {
    const name = "sda" + idx++;
    sda.parts.push({ name, size: p.size, type: "part" });
    const dev = "/dev/" + name;
    m.fsys[dev] = { type: p.mnt === "/boot/efi" ? "vfat" : "xfs", uuid: p.mnt === "/boot/efi" ? hex(4).toUpperCase() + "-" + hex(4).toUpperCase() : uuid(), size: p.size, used: p.mnt === "/boot" ? 0.3 : 0.007 };
    used += p.size;
  }
  const pvName = "sda" + idx;
  const pvSize = sda.size - used;
  sda.parts.push({ name: pvName, size: pvSize, type: "part", lvm: true });
  m.lvm.pvs["/dev/" + pvName] = { vg: "rl", size: pvSize };
  m.lvm.vgs.rl = { pvs: ["/dev/" + pvName] };
  for (const p of lvs) {
    const lv = p.mnt === "swap" ? "swap" : p.mnt === "/" ? "root" : p.mnt.slice(1).replace(/\//g, "_");
    m.lvm.lvs["rl/" + lv] = { size: p.size };
    const dev = `/dev/mapper/rl-${lv}`;
    m.fsys[dev] = { type: p.mnt === "swap" ? "swap" : "xfs", uuid: uuid(), size: p.size, used: p.mnt === "/" ? 3.2 : p.mnt === "/var" ? 0.6 : 0.05 };
  }
  // fstab
  let t = "\n#\n# /etc/fstab\n# Created by anaconda\n#\n# Accessible filesystems, by reference, are maintained under '/dev/disk/'.\n# See man pages fstab(5), findfs(8), mount(8) and/or blkid(8) for more info.\n#\n# After editing this file, run 'systemctl daemon-reload' to update systemd\n# units generated from this file.\n#\n";
  const ordered = [...lvs.filter((p) => p.mnt === "/"), ...plain, ...lvs.filter((p) => p.mnt !== "/")];
  for (const p of ordered) {
    if (p.mnt === "/boot/efi" || p.mnt === "/boot") {
      const part = sda.parts[plain.indexOf(p)];
      const f = m.fsys["/dev/" + part.name];
      t += `UUID=${f.uuid} ${p.mnt.padEnd(23)} ${f.type.padEnd(7)} ${p.mnt === "/boot/efi" ? "umask=0077,shortname=winnt" : "defaults"} 0 ${p.mnt === "/boot/efi" ? 2 : 0}\n`;
    } else {
      const lv = p.mnt === "swap" ? "swap" : p.mnt === "/" ? "root" : p.mnt.slice(1).replace(/\//g, "_");
      t += `/dev/mapper/rl-${lv}`.padEnd(24) + ` ${(p.mnt === "swap" ? "none" : p.mnt).padEnd(23)} ${(p.mnt === "swap" ? "swap" : "xfs").padEnd(7)} defaults        0 0\n`;
    }
  }
  wfile(m, "/etc/fstab", t);
}
const vgSize = (m, vg) => (m.lvm.vgs[vg] ? m.lvm.vgs[vg].pvs.reduce((a, p) => a + (m.lvm.pvs[p] ? m.lvm.pvs[p].size : 0), 0) : 0);
const vgUsed = (m, vg) => Object.entries(m.lvm.lvs).filter(([k]) => k.startsWith(vg + "/")).reduce((a, [, v]) => a + v.size, 0);
function devExists(m, dev) {
  if (/^\/dev\/(sd[a-z]|vd[a-z])$/.test(dev)) return !!m.blk[dev.slice(5)];
  if (/^\/dev\/(sd[a-z]|vd[a-z])\d+$/.test(dev)) { const d = m.blk[dev.slice(5, 8)]; return !!(d && d.parts.some((p) => "/dev/" + p.name === dev)); }
  const lv = lvKey(dev);
  if (lv) return !!m.lvm.lvs[lv];
  return false;
}
function lvKey(dev) {
  let mm = dev.match(/^\/dev\/mapper\/([A-Za-z0-9_.+]+?)-([A-Za-z0-9_.+]+)$/); if (mm) return mm[1] + "/" + mm[2];
  mm = dev.match(/^\/dev\/([A-Za-z0-9_.+]+)\/([A-Za-z0-9_.+]+)$/); if (mm && !["mapper", "disk"].includes(mm[1])) return mm[1] + "/" + mm[2];
  return null;
}
const canonDev = (dev) => { const k = lvKey(dev); return k ? "/dev/mapper/" + k.replace("/", "-") : dev; };
function devSize(m, dev) {
  const k = lvKey(dev); if (k && m.lvm.lvs[k]) return m.lvm.lvs[k].size;
  if (/^\/dev\/[sv]d[a-z]$/.test(dev) && m.blk[dev.slice(5)]) return m.blk[dev.slice(5)].size;
  const d = m.blk[dev.slice(5, 8)]; if (d) { const p = d.parts.find((x) => "/dev/" + x.name === dev); if (p) return p.size; }
  return 0;
}
function resolveFsDev(m, spec) {
  if (spec.startsWith("UUID=")) { const u = spec.slice(5).replace(/"/g, ""); return Object.keys(m.fsys).find((d) => m.fsys[d].uuid === u) || null; }
  const c = canonDev(spec);
  return m.fsys[c] ? c : null;
}
function mountUsage(m, mnt) {
  const mo = m.mounts.find((x) => x.mnt === mnt); if (!mo) return 0;
  const f = m.fsys[mo.dev];
  let used = f ? f.used : 0;
  const others = m.mounts.map((x) => x.mnt).filter((x) => x !== mnt && x.startsWith(mnt === "/" ? "/" : mnt + "/"));
  for (const [p, n] of Object.entries(m.fs)) {
    if (n.t !== "f" || !n.size) continue;
    if (mountOf(m, p) === mnt) used += n.size;
  }
  for (const h of m.held) if (h.mnt === mnt && SVCactive(m, h.proc)) used += h.size;
  return used;
}
function mountOf(m, p) { let best = "/"; for (const x of m.mounts) { if (x.type === "swap") continue; if ((p === x.mnt || p.startsWith(x.mnt === "/" ? "/" : x.mnt + "/")) && x.mnt.length > best.length) best = x.mnt; } return best; }
const SVCactive = (m, s) => !!(m.svc[s] && m.svc[s].active);

// ---- 起動（再起動） ----
function parseFstab(m) {
  const lines = (readF(m, "/etc/fstab") || "").split("\n");
  const ents = [];
  lines.forEach((l, i) => { const t = l.trim(); if (!t || t.startsWith("#")) return; const f = t.split(/\s+/); ents.push({ line: i + 1, spec: f[0], mnt: f[1], type: f[2], opts: f[3] || "defaults", raw: t, bad: f.length < 4 }); });
  return ents;
}
function doMountAll(m) {
  const errs = [];
  for (const e of parseFstab(m)) {
    if (e.bad) { errs.push(`mount: /etc/fstab: parse error at line ${e.line} -- ignored`); continue; }
    if (e.type === "swap") { const d = resolveFsDev(m, e.spec); if (!d && !e.opts.includes("nofail")) errs.push(`swapon: ${e.spec}: スワップ領域が見つかりません`); else if (d && !m.mounts.some((x) => x.dev === d)) m.mounts.push({ dev: d, mnt: "[SWAP]", type: "swap" }); continue; }
    if (m.mounts.some((x) => x.mnt === e.mnt)) continue;
    const d = resolveFsDev(m, e.spec);
    if (!d) { if (!e.opts.includes("nofail")) errs.push(`mount: ${e.mnt}: special device ${e.spec} does not exist.`); continue; }
    if (m.fsys[d].type !== e.type && e.type !== "auto") { errs.push(`mount: ${e.mnt}: wrong fs type, bad option, bad superblock on ${d}, missing codepage or helper program, or other error.`); continue; }
    mkdirp(m, e.mnt);
    m.mounts.push({ dev: d, mnt: e.mnt, type: m.fsys[d].type, opts: e.opts });
  }
  return errs;
}
function bootUp(m, first) {
  m.mounts = []; m.ipRun = {}; m.gwRun = {}; m.dnsRun = []; m.held = []; m.emergency = false; m.sudoOk = {};
  m.user = m.users[m.loginUser] ? m.loginUser : "root"; m.userStack = []; m.cwd = m.users[m.user].home;
  if (!first) m.boot++;
  m.uptimeBase = Date.now();
  m.hostname = (readF(m, "/etc/hostname") || "localhost").trim() || "localhost";
  m.fw.run = clone(m.fw.perm);
  const sc = (readF(m, "/etc/selinux/config") || "").match(/^SELINUX=(\w+)/m);
  m.selinux = sc ? sc[1] : "enforcing";
  m.boolsRun = clone(m.bools);
  Object.values(m.svc).forEach((s) => (s.active = false));
  log(m, "kernel", "Linux version 5.14.0-427.13.1.el9_4.x86_64 (mockbuild@x86-64-01.build.eng.rdu2.redhat.com)");
  m.fstabRef = readF(m, "/etc/fstab") || "";
  const errs = doMountAll(m);
  if (errs.length) {
    m.emergency = true; m.emergencyErr = errs;
    errs.forEach((e) => log(m, "systemd", e, "err"));
    log(m, "systemd", "Dependency failed for Local File Systems.", "err");
    return;
  }
  m.mounts.unshift(...[]);
  finishBoot(m);
}
function finishBoot(m) {
  m.emergency = false;
  // ネットワーク
  for (const p of m.nm.filter((x) => x.auto && x.type !== "ethernet-port")) nmUp(m, p, true);
  // サービス
  for (const [n, s] of Object.entries(m.svc)) if (s.enabled && svcInstalled(m, n)) svcStart(m, n, true);
  log(m, "systemd", "Reached target Multi-User System.");
  if (typeof afterBoot === "function") afterBoot(m);
}
function svcInstalled(m, n) { const s = SVC[n]; if (!s) return !!m.svc[n]; return s.pkg === null ? !!m.svc[n] : m.pkgs.includes(s.pkg); }
function log(m, proc, msg, lvl = "info", unit) {
  const d = new Date(); const t = typeof S !== "undefined" && S && S.clock && typeof jst === "function" ? jst(S.clock) : null;
  const ts = t ? `${"Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[t.mo - 1]} ${String(t.d).padStart(2, " ")} ${pad2(t.h)}:${pad2(t.mi)}:${pad2(t.s)}` : d.toLocaleString("en-US", { month: "short" }) + " " + String(d.getDate()).padStart(2, " ") + " " + d.toTimeString().slice(0, 8);
  m.logs.push({ ts, proc, msg, lvl, unit: unit || proc, boot: m.boot });
  if (m.logs.length > 400) m.logs.splice(0, m.logs.length - 400);
}

// ---- ファイル読み書き（動的ファイルを含む） ----
function readF(m, p) {
  const dyn = DYN[p]; if (dyn) return dyn(m);
  if (p.startsWith("/etc/NetworkManager/system-connections/")) { const n = baseOf(p).replace(/\.nmconnection$/, ""); const pr = m.nm.find((x) => x.name === n); if (pr) return nmFile(pr); }
  const n = m.fs[p];
  return n && n.t === "f" ? n.c : null;
}
const DYN = {
  "/etc/passwd": (m) => Object.entries({ bin: { uid: 1, home: "/bin" }, daemon: { uid: 2, home: "/sbin" }, ...m.users }).map(([u, x]) => `${u}:x:${x.uid}:${x.gid ?? x.uid}:${u === "root" ? "root" : ""}:${x.home}:${x.uid >= 1000 || x.uid === 0 ? "/bin/bash" : "/sbin/nologin"}`).join("\n") + "\n" + (m.pkgs.includes("httpd") ? "apache:x:48:48:Apache:/usr/share/httpd:/sbin/nologin\n" : "") + (m.pkgs.includes("mariadb-server") ? "mysql:x:27:27:MariaDB Server:/var/lib/mysql:/sbin/nologin\n" : ""),
  "/etc/group": (m) => Object.entries(m.groups).map(([g, id]) => `${g}:x:${id}:${Object.entries(m.users).filter(([u, x]) => x.groups.includes(g) && g !== u).map(([u]) => u).join(",")}`).join("\n") + "\n",
  "/etc/shadow": (m) => Object.entries(m.users).map(([u, x]) => `${u}:${x.pw ? "$6$" + hex(8) + "$" + hex(40) : "!!"}:19700:0:99999:7:::`).join("\n") + "\n",
  "/etc/resolv.conf": (m) => "# Generated by NetworkManager\n" + (m.dnsRun.length ? "search lab.local\n" : "") + m.dnsRun.map((d) => "nameserver " + d).join("\n") + "\n",
  "/proc/cpuinfo": (m) => Array.from({ length: m.kind === "vm" ? 2 : 4 }, (_, i) => `processor\t: ${i}\nvendor_id\t: GenuineIntel\nmodel name\t: Intel(R) Xeon(R) Gold 6430\nflags\t\t: fpu vme de pse tsc msr pae mce cx8 apic sep ${m.kind === "vm" ? "hypervisor " : "vmx "}aes avx avx2\n`).join("\n"),
  "/proc/meminfo": (m) => `MemTotal:       ${m.kind === "vm" ? "3825260" : "65537280"} kB\nMemFree:        ${m.kind === "vm" ? "2981024" : "60123456"} kB\n`,
  "/proc/net/bonding/bond0": (m) => { const b = m.nm.find((x) => x.type === "bond" && x.ifname === "bond0"); if (!b) return null; const ports = m.nm.filter((x) => x.master === "bond0").map((x) => x.ifname); const up = ports.filter((p) => linkUp(m, p)); return `Ethernet Channel Bonding Driver: v5.14.0-427.13.1.el9_4.x86_64\n\nBonding Mode: ${/802\.3ad|mode=4/.test(b.bondOpts) ? "IEEE 802.3ad Dynamic link aggregation" : "fault-tolerance (active-backup)"}\nPrimary Slave: None\nCurrently Active Slave: ${up[0] || "None"}\nMII Status: ${up.length ? "up" : "down"}\nMII Polling Interval (ms): 100\n\n` + ports.map((p) => `Slave Interface: ${p}\nMII Status: ${linkUp(m, p) ? "up" : "down"}\nSpeed: ${linkUp(m, p) ? "25000 Mbps" : "Unknown"}\nPermanent HW addr: ${m.nics[p].mac}\n`).join("\n"); },
};
function nmFile(p) {
  let t = `[connection]\nid=${p.name}\nuuid=${p.uuid}\ntype=${p.type === "bond" ? "bond" : "ethernet"}\ninterface-name=${p.ifname}\n` + (p.auto ? "" : "autoconnect=false\n") + (p.master ? `controller=${p.master}\nport-type=bond\n` : "") + "\n";
  if (p.type === "bond") t += `[bond]\n${(p.bondOpts || "mode=balance-rr").split(",").join("\n")}\n\n`;
  if (!p.master) t += `[ipv4]\nmethod=${p.method}\n` + p.addrs.map((a, i) => `address${i + 1}=${a}${i === 0 && p.gw ? "," + p.gw : ""}`).join("\n") + (p.addrs.length ? "\n" : "") + (p.dns.length ? `dns=${p.dns.join(";")};\n` : "") + "\n[ipv6]\nmethod=auto\n";
  return t;
}

// ---- ネットワーク ----
function linkUp(m, ifn) { return !!(m.nics[ifn] && LINK(m, ifn)); }
function ifVlan(m, ifn) {
  const b = m.nm.find((x) => x.type === "bond" && x.ifname === ifn);
  if (b) { const ports = m.nm.filter((x) => x.master === ifn).map((x) => x.ifname).filter((p) => linkUp(m, p)); return ports.length ? VLAN(m, ports[0]) : null; }
  return linkUp(m, ifn) ? VLAN(m, ifn) : null;
}
function nmUp(m, p, quiet) {
  if (p.master) { const mp = m.nm.find((x) => x.name === p.master || x.ifname === p.master); if (mp) return nmUp(m, mp, quiet); return { e: `エラー: 接続の有効化に失敗しました: コントローラー '${p.master}' が見つかりません` }; }
  const dev = p.ifname;
  const isBond = p.type === "bond";
  const carrier = isBond ? m.nm.filter((x) => x.master === dev || x.master === p.name).some((x) => linkUp(m, x.ifname)) : linkUp(m, dev);
  // 同じデバイスの他プロファイルを無効化
  for (const ifn of Object.keys(m.ipRun)) if (ifn === dev) delete m.ipRun[ifn];
  if (isBond) for (const port of m.nm.filter((x) => x.master === dev || x.master === p.name)) { delete m.ipRun[port.ifname]; delete m.gwRun[port.ifname]; }
  m.active = m.active || {};
  if (!carrier) { m.active[dev] = null; return { e: `エラー: 接続の有効化に失敗しました: 次のデバイスがキャリアを検出していません（ケーブル未接続）: ${dev}\nヒント: ケーブル接続（物理ラボ P-1）を確認してください` }; }
  if (p.method === "auto") { m.active[dev] = p.name; m.ipRun[dev] = []; delete m.gwRun[dev]; return quiet ? {} : { e: "エラー: 接続の有効化に失敗しました: IP 設定を利用できませんでした（DHCP サーバーから応答がありません）" }; }
  m.active[dev] = p.name;
  m.ipRun[dev] = p.addrs.map((a) => { const [ip, pf] = a.split("/"); return { ip, pfx: +(pf || 24) }; });
  if (p.gw) m.gwRun[dev] = p.gw; else delete m.gwRun[dev];
  m.dnsRun = [...new Set([...p.dns])];
  log(m, "NetworkManager", `<info>  device (${dev}): Activation: successful, device activated.`);
  return { o: `接続が正常にアクティベートされました (D-Bus アクティブパス: /org/freedesktop/NetworkManager/ActiveConnection/${Math.floor(rnd() * 9) + 2})` };
}
function myAddrs(m) { const r = []; for (const [ifn, list] of Object.entries(m.ipRun)) for (const a of list || []) r.push({ ifn, ...a }); return r; }
function defaultGw(m) { const g = Object.entries(m.gwRun)[0]; return g ? { ifn: g[0], gw: g[1] } : null; }
// あるIPに L2 で届く自分のインターフェース
function l2If(m, ip) { for (const a of myAddrs(m)) if (inNet(ip, a.ip, a.pfx)) { const v = ifVlan(m, a.ifn); const vn = vlanOfIp(a.ip); if (v != null && v === vn && vlanOfIp(ip) === v) return a; } return null; }
function hostByIp(ip) {
  for (const mm of Object.values(S.m)) { if (!mm) continue; for (const a of myAddrs(mm)) if (a.ip === ip) { const v = ifVlan(mm, a.ifn); if (v != null && v === vlanOfIp(ip)) return mm; } }
  return null;
}
// src から dst へ IP で届くか（往復）
function reach(src, dst) {
  if (dst === "127.0.0.1" || myAddrs(src).some((a) => a.ip === dst)) return { ok: true, local: true, host: src };
  if (src.emergency) return { ok: false, why: "ネットワーク未起動" };
  const dstHost = hostByIp(dst);
  const infra = INFRA(dst);
  if (!dstHost && !infra) {
    const vl = vlanOfIp(dst); if (vl == null) return { ok: false, why: "到達不可（ラボ外のアドレス）" };
  }
  let via = l2If(src, dst);
  if (!via) {
    const g = defaultGw(src);
    if (!g) return { ok: false, why: "connect: ネットワークに届きません（デフォルトゲートウェイ未設定）" };
    if (!l2If(src, g.gw) || !LAB.infra[g.gw]) return { ok: false, why: `ゲートウェイ ${g.gw} に届きません` };
  }
  if (infra) return { ok: true, infra };
  if (!dstHost) return { ok: false, why: "宛先ホストが応答しません" };
  if (dstHost.emergency) return { ok: false, why: "宛先ホストが応答しません" };
  // 戻り経路
  if (!l2If(dstHost, myAddrs(src).find((a) => a.ip)?.ip || "0.0.0.0")) { const g2 = defaultGw(dstHost); if (!g2 || !l2If(dstHost, g2.gw)) return { ok: false, why: "宛先ホストから戻りの経路がありません（宛先のゲートウェイ設定を確認）" }; }
  return { ok: true, host: dstHost };
}
function srcIpFor(m, dst) { const a = l2If(m, dst); if (a) return a.ip; const g = defaultGw(m); if (g) { const b = l2If(m, g.gw); if (b) return b.ip; } return (myAddrs(m)[0] || {}).ip || "127.0.0.1"; }
function resolve(m, name) {
  if (validIp(name)) return name;
  if (name === "localhost") return "127.0.0.1";
  const hosts = (readF(m, "/etc/hosts") || "").split("\n");
  for (const l of hosts) { const f = l.replace(/#.*/, "").trim().split(/\s+/); if (f.length > 1 && f.slice(1).includes(name)) return f[0]; }
  if (name === m.hostname || name === m.hostname.split(".")[0]) return (myAddrs(m)[0] || {}).ip || "127.0.0.1";
  for (const d of m.dnsRun) {
    if (!LAB.infra[d] || !LAB.infra[d].dns) continue;
    if (!reach(m, d).ok) continue;
    const r = LAB.dns[name] || LAB.dns[name + ".lab.local"];
    return r || "NXDOMAIN";
  }
  return null;
}
function fwAllows(m, port, srcIp, proto = "tcp") {
  if (!SVCactive(m, "firewalld")) return true;
  const z = m.fw.run;
  if (z.ports.some((p) => { const [r, pr] = p.split("/"); if (pr !== proto) return false; const [a, b] = r.split("-").map(Number); return b ? port >= a && port <= b : port === a; })) return true;
  if (z.services.some((s) => (FW_SVC[s] || []).includes(port))) return true;
  for (const r of z.rich) {
    const sm = r.match(/source address="?([\d.\/]+)"?/), svc = r.match(/service name="?([\w-]+)"?/), pt = r.match(/port port="?(\d+)"? protocol="?(\w+)"?/);
    const okSrc = !sm || (() => { const [n, p] = sm[1].split("/"); return inNet(srcIp, n, +(p || 32)); })();
    const okSvc = (svc && (FW_SVC[svc[1]] || []).includes(port)) || (pt && +pt[1] === port);
    if (okSrc && okSvc && /accept/.test(r)) return true;
  }
  return false;
}
function listening(m, port) {
  if (typeof jp1Listen === "function") { const j = jp1Listen(m, port); if (j) return j; }
  for (const [n, s] of Object.entries(SVC)) if (SVCactive(m, n) && (s.tcp || []).includes(port)) return n;
  if (port === 443 && SVCactive(m, "httpd") && m.pkgs.includes("mod_ssl")) return "httpd";
  return null;
}
// TCP 接続を試す
function tcpConnect(src, host, port) {
  const ip = resolve(src, host);
  if (ip === null) return { ok: false, e: `名前を解決できません: ${host}（DNS 設定を確認）` };
  if (ip === "NXDOMAIN") return { ok: false, e: `名前を解決できません: ${host}` };
  const r = reach(src, ip);
  if (!r.ok) return { ok: false, e: r.why, timeout: true };
  const dst = r.host;
  if (!dst) return { ok: false, e: "Connection refused", refused: true };
  const sip = r.local ? "127.0.0.1" : srcIpFor(src, ip);
  if (!r.local && !fwAllows(dst, port, sip)) return { ok: false, e: "No route to host（宛先のファイアウォールで拒否）", fw: true, dst };
  const svc = listening(dst, port);
  if (!svc) return { ok: false, e: "Connection refused（そのポートで待ち受けているサービスがありません）", refused: true, dst };
  return { ok: true, dst, svc, sip, ip };
}
