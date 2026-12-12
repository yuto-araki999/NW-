// ===== ラボ全体の状態（物理・仮想）と、マシンを作る処理 =====
let S;
const DISKS = [
  { slot: 0, size: 447, label: "480GB SATA SSD" }, { slot: 1, size: 447, label: "480GB SATA SSD" },
  { slot: 2, size: 1788, label: "1.92TB SAS SSD" }, { slot: 3, size: 1788, label: "1.92TB SAS SSD" }, { slot: 4, size: 1788, label: "1.92TB SAS SSD" }, { slot: 5, size: 1788, label: "1.92TB SAS SSD" },
];
const PORTS = { "SW1 Gi1/0/11": { vlan: 10, sw: "SW1" }, "SW1 Gi1/0/12": { vlan: 10, sw: "SW1" }, "SW2 Gi1/0/11": { vlan: 10, sw: "SW2" }, "SW2 Gi1/0/12": { vlan: 10, sw: "SW2" }, "管理SW Gi1/0/5": { vlan: 99, sw: "MGMT" }, "管理SW Gi1/0/6": { vlan: 99, sw: "MGMT" } };
const ESX_UPLINK = { vmnic0: { port: "管理SW Gi1/0/1", allow: [99] }, vmnic1: { port: "管理SW Gi1/0/2", allow: [99] }, vmnic2: { port: "SW1 Gi1/0/21", allow: [10, 20, 97] }, vmnic3: { port: "SW2 Gi1/0/21", allow: [10, 20, 97] } };
function freshState() {
  return {
    v: 1,
    phys: {
      rackU: "", rails: false, cab: { psu1: "", psu2: "", nic1: "", nic2: "", bmc: "" }, power: false, posted: false,
      bmc: { ip: "", mask: "", gw: "", ntp: "", pwChanged: false, iso: false },
      bios: { bootMode: "Legacy BIOS (CSM)", secureBoot: "無効", profile: "省電力（OS 制御）", acRecovery: "電源オフのまま", firstBoot: "内蔵ディスク（RAID）", vt: "有効", saved: false },
      raid: { disks: DISKS.map((d) => ({ ...d, state: "未構成" })), vds: [], hs: null, boot: null, rebuilt: false, failed: null },
      inst: { stage: "off", lang: "日本語", tz: "America/New_York", soft: "サーバー (GUI 使用)", dest: "", part: "auto", parts: [{ mnt: "/boot/efi", size: 0.6 }, { mnt: "/boot", size: 1 }, { mnt: "/", size: 50 }, { mnt: "/var", size: 20 }, { mnt: "/home", size: 10 }, { mnt: "swap", size: 8 }], hostname: "localhost.localdomain", rootPw: "", rootLock: true, rootSsh: false, user: { name: "", pw: "", admin: false }, msg: "" },
      booted: false,
    },
    virt: {
      esx: { nics: ["vmnic0"], vlan: 0, ipMode: "dhcp", ip: "", mask: "", gw: "", dns1: "", dns2: "", hostname: "localhost", tested: null, ntp: "", ntpOn: false, ssh: false },
      vsw: [{ name: "vSwitch0", uplinks: ["vmnic0"], pgs: [{ name: "Management Network", vlan: 0, vmk: true }, { name: "VM Network", vlan: 0 }] }],
      vmk: [{ name: "vmk0", pg: "Management Network", ip: "", mask: "255.255.255.0", svc: ["管理"] }],
      iscsi: { on: false, targets: [], scanned: false, luns: [] },
      ds: [{ name: "datastore1", size: 120, type: "VMFS6", dev: "ローカル M.2 SSD", files: [] }],
      vms: [], contention: false,
    },
    m: {}, done: {}, track: {}, cur: "P-1", ws: "phys", termMid: null, term: {}, ui: { phys: "rack", virt: "dcui" },
  };
}
function curMachine() { return S.m[S.termMid] || null; }

// ---- 物理リンク・VLAN ----
function LINK(m, ifn) {
  if (m.kind === "client") return true;
  if (m.kind === "phys") { if (!S.phys.power || !S.phys.booted) return false; const c = { ens1f0: S.phys.cab.nic1, ens1f1: S.phys.cab.nic2 }[ifn]; return !!PORTS[c]; }
  if (m.kind === "vm") { const vm = vmOf(m.id); if (!vm || vm.power !== "on" || !vm.nicOn) return false; const pg = pgFind(vm.pg); return !!(pg && pg.vs.uplinks.length); }
  return false;
}
function VLAN(m, ifn) {
  if (m.kind === "client") return 10;
  if (m.kind === "phys") { const c = { ens1f0: S.phys.cab.nic1, ens1f1: S.phys.cab.nic2 }[ifn]; return PORTS[c] ? PORTS[c].vlan : null; }
  if (m.kind === "vm") { const vm = vmOf(m.id); const pg = vm && pgFind(vm.pg); if (!pg || !pg.vlan) return null; return pg.vs.uplinks.some((u) => ESX_UPLINK[u].allow.includes(pg.vlan)) ? pg.vlan : null; }
  return null;
}
function pgFind(name) { for (const vs of S.virt.vsw) { const pg = vs.pgs.find((p) => p.name === name); if (pg) return { ...pg, vs }; } return null; }
const vmOf = (mid) => S.virt.vms.find((v) => v.mid === mid);
// ラボの「常にいる機器」＋設定済みの BMC / ESXi 管理 IP
function INFRA(ip) {
  if (LAB.infra[ip]) return LAB.infra[ip];
  if (bmcUp() && ip === S.phys.bmc.ip) return { vlan: 99, name: "BMC（tky-web01）" };
  const e = S.virt.esx; if (esxMgmtOk() && ip === e.ip) return { vlan: 99, name: "esx01" };
  const k = S.virt.vmk.find((v) => v.name === "vmk1"); if (k && k.ip && ip === k.ip && storageNetOk()) return { vlan: 97, name: "esx01 vmk1" };
  return null;
}
function bmcUp() { const b = S.phys.bmc; return (PORTS[S.phys.cab.bmc] || {}).sw === "MGMT" && (S.phys.cab.psu1 || S.phys.cab.psu2) && b.ip && inNet(b.ip, "192.168.99.0", 24) && mask2pfx(b.mask) === 24; }

// ---- ESXi 管理ネットワーク ----
function esxMgmtResult() {
  const e = S.virt.esx; const r = [];
  const allowed = e.nics.length && e.nics.every((n) => ESX_UPLINK[n].allow.includes(+e.vlan));
  const ipOk = e.ipMode === "static" && validIp(e.ip) && inNet(e.ip, "192.168.99.0", 24) && mask2pfx(e.mask) === 24;
  const gwOk = ipOk && allowed && e.gw === "192.168.99.1";
  r.push({ t: `デフォルトゲートウェイ (${e.gw || "未設定"}) への ping`, ok: gwOk, why: !e.nics.length ? "NIC が選ばれていません" : !allowed ? `選んだ NIC の先のスイッチポートは VLAN ${+e.vlan || "なし（タグなし）"} を通しません` : e.ipMode !== "static" ? "DHCP サーバーがないので IP が取れていません" : !ipOk ? "IP アドレスかサブネットマスクが管理セグメント 192.168.99.0/24 に合っていません" : "ゲートウェイのアドレスが違います" });
  const dnsOk = gwOk && [e.dns1, e.dns2].some((d) => LAB.infra[d] && LAB.infra[d].dns);
  r.push({ t: `プライマリ DNS (${e.dns1 || "未設定"}) への ping`, ok: dnsOk, why: !gwOk ? "ゲートウェイに届かないので試せません" : "DNS サーバーのアドレスが違います（192.168.10.53）" });
  const fq = e.hostname.includes(".") ? e.hostname : e.hostname + ".lab.local";
  const nameOk = dnsOk && LAB.dns[fq] === e.ip;
  r.push({ t: `ホスト名 ${fq} の名前解決`, ok: nameOk, why: !dnsOk ? "DNS に届かないので試せません" : `DNS に登録されている esx01.lab.local（192.168.99.21）とホスト名か IP が一致しません` });
  return r;
}
const esxMgmtOk = () => esxMgmtResult().every((x) => x.ok);
function storageNetOk() { const k = S.virt.vmk.find((v) => v.name === "vmk1"); if (!k) return false; const pg = pgFind(k.pg); return !!(pg && pg.vlan === 97 && pg.vs.uplinks.some((u) => ESX_UPLINK[u].allow.includes(97)) && validIp(k.ip) && inNet(k.ip, "192.168.97.0", 24) && mask2pfx(k.mask) === 24); }

// ---- RAID ----
const RAID_RULE = { RAID0: { min: 1, cap: (n, s) => n * s, tol: 0 }, RAID1: { min: 2, max: 2, cap: (n, s) => s, tol: 1 }, RAID5: { min: 3, cap: (n, s) => (n - 1) * s, tol: 1 }, RAID6: { min: 4, cap: (n, s) => (n - 2) * s, tol: 2 }, RAID10: { min: 4, even: true, cap: (n, s) => (n / 2) * s, tol: 1 } };
function vdCap(level, slots) { const s = Math.min(...slots.map((i) => DISKS[i].size)); return RAID_RULE[level].cap(slots.length, s); }
function vdState(vd) { const r = S.phys.raid; const bad = vd.slots.filter((i) => r.disks[i].state === "故障").length; return bad === 0 ? "最適 (Optimal)" : bad <= RAID_RULE[vd.level].tol ? "劣化 (Degraded)" : "オフライン (Failed)"; }

// ---- インストール → マシン作成 ----
function physInstall() {
  const P = S.phys, I = P.inst, r = P.raid;
  const vd = r.vds.find((v) => v.name === I.dest); const other = r.vds.filter((v) => v !== vd);
  const blk = { sda: { size: vd.cap, parts: [], model: `PERC H965i ${vd.level} VD (${vd.name})` } };
  other.forEach((v, i) => (blk["sd" + "bcd"[i]] = { size: v.cap, parts: [], model: `PERC H965i ${v.level} VD (${v.name})` }));
  const layout = I.part === "auto" ? autoLayout(vd.cap, P.bios.bootMode) : I.parts.map((p) => ({ mnt: p.mnt, size: +p.size }));
  const m = newLinux({ id: "web", kind: "phys", hostname: I.hostname, nics: { ens1f0: { mac: "b4:96:91:a1:2c:10" }, ens1f1: { mac: "b4:96:91:a1:2c:11" } }, blk, layout, tz: I.tz, rootPw: !I.rootLock && I.rootPw, rootSsh: !I.rootLock && I.rootSsh, user: I.user.name ? { name: I.user.name, admin: I.user.admin, pw: I.user.pw } : null, extraPkgs: I.soft.includes("GUI") ? ["cockpit"] : [] });
  if (!I.rootLock) m.users.root.pwv = I.rootPw;
  m.installedSoft = I.soft;
  S.m.web = m; S.termMid = S.termMid || "web";
  return m;
}
function autoLayout(cap, bootMode) { const L = []; if (bootMode === "UEFI") L.push({ mnt: "/boot/efi", size: 0.6 }); L.push({ mnt: "/boot", size: 1 }); const root = Math.min(70, cap * 0.5); L.push({ mnt: "/", size: root }); L.push({ mnt: "swap", size: Math.min(8, cap * 0.1) }); L.push({ mnt: "/home", size: Math.max(1, cap - root - 9.6 - 1) }); return L; }
function vmInstall(vm, I) {
  const layout = I.part === "auto" ? autoLayout(vm.disk, vm.fw === "EFI" ? "UEFI" : "BIOS") : I.parts.map((p) => ({ mnt: p.mnt, size: +p.size }));
  const m = newLinux({ id: "db", kind: "vm", hostname: I.hostname, nics: { ens192: { mac: "00:50:56:8a:3f:21" } }, blk: { sda: { size: vm.disk, parts: [], model: "VMware Virtual disk" } }, layout, tz: I.tz, rootPw: !I.rootLock && I.rootPw, rootSsh: !I.rootLock && I.rootSsh, user: I.user.name ? { name: I.user.name, admin: I.user.admin, pw: I.user.pw } : null, extraPkgs: ["open-vm-tools"] });
  m.installedSoft = I.soft;
  vm.mid = "db"; S.m.db = m;
  return m;
}
function newInst() { return { stage: "off", lang: "日本語", tz: "America/New_York", soft: "サーバー (GUI 使用)", dest: "", part: "auto", parts: [{ mnt: "/boot/efi", size: 0.6 }, { mnt: "/boot", size: 1 }, { mnt: "/", size: 20 }, { mnt: "/var", size: 12 }, { mnt: "swap", size: 2 }], hostname: "localhost.localdomain", rootPw: "", rootLock: true, rootSsh: false, user: { name: "", pw: "", admin: false }, msg: "" }; }
// インストール内容の検証（共通）
function instProblems(I, ctx) {
  const p = [];
  if (!I.dest) p.push("インストール先のディスクが選ばれていません");
  if (I.part === "custom") {
    const mnts = I.parts.map((x) => x.mnt);
    if (!mnts.includes("/")) p.push("/（ルート）のパーティションがありません");
    if (ctx.uefi && !mnts.includes("/boot/efi")) p.push("UEFI で起動するには /boot/efi（EFI システムパーティション）が必要です");
    if (!ctx.uefi && mnts.includes("/boot/efi")) p.push("BIOS（レガシー）起動なのに /boot/efi があります。BIOS 設定を UEFI にするか /boot/efi を外します");
    const tot = I.parts.reduce((a, x) => a + (+x.size || 0), 0); if (tot > ctx.cap) p.push(`合計 ${gib(tot)} がディスク容量 ${gib(ctx.cap)} を超えています`);
    if (I.parts.some((x) => !(+x.size > 0))) p.push("サイズが 0 または空の行があります");
    if (new Set(mnts).size !== mnts.length) p.push("同じマウントポイントが 2 回あります");
  }
  if (I.rootLock && !(I.user.name && I.user.admin)) p.push("root アカウントをロックするなら、管理者権限（wheel）を持つユーザーを作る必要があります");
  if (!I.rootLock && I.rootPw.length < 8) p.push("root パスワードは 8 文字以上にします");
  if (I.user.name && !/^[a-z_][a-z0-9_-]*$/.test(I.user.name)) p.push("ユーザー名は英小文字で始めます");
  if (I.user.name && I.user.pw.length < 8) p.push("ユーザーのパスワードは 8 文字以上にします");
  if (!/^[A-Za-z0-9][A-Za-z0-9.-]*$/.test(I.hostname)) p.push("ホスト名に使えない文字があります");
  return p;
}

// ---- スナップショット ----
function snapTake(vm, name, mem) { vm.snaps.push({ name, mem, at: new Date().toLocaleString("ja-JP"), state: vm.mid && S.m[vm.mid] ? clone(S.m[vm.mid]) : null, power: vm.power, hist: vm.mid && S.m[vm.mid] ? S.m[vm.mid].history.length : 0 }); S.track.snapTaken = true; }
function snapRevert(vm, i) {
  const sn = vm.snaps[i]; if (!sn || !sn.state) return;
  S.m[vm.mid] = clone(sn.state);
  if (sn.mem && sn.power === "on") vm.power = "on"; else vm.power = "off";
  S.track.snapReverted = true; S.track.revertedTo = sn.name;
}

// ---- 疑似クライアント PC（192.168.10.100） ----
function clientPC() { return { id: "client", kind: "client", hostname: "client-pc", nics: { eth0: {} }, nm: [], ipRun: { eth0: [{ ip: "192.168.10.100", pfx: 24 }] }, gwRun: { eth0: "192.168.10.1" }, dnsRun: ["192.168.10.53"], fs: {}, svc: {}, users: {}, pkgs: [], track: {}, mounts: [], emergency: false }; }
function clientCheck() { const c = clientPC(); const r = httpGet(c, "http://tky-web01.lab.local/"); const ok = r.code === 200 && /tky-web01/.test(r.body || ""); S.track.client = { ok, at: Date.now(), code: r.code || 0, e: r.e || "", body: (r.body || "").slice(0, 200) }; return S.track.client; }

const HELP = `よく使うコマンド（演習環境で使えるもの）
  ファイル   ls -l / cd / cat / vi / cp / mv / rm / mkdir -p / grep / tail / head / tee / sed -i
  ユーザー   useradd / passwd / usermod -aG / id / su - / sudo / exit
  ネットワーク nmcli con show / nmcli con mod / nmcli con up / ip a / ip r / ping -c 3
  時刻       timedatectl / chronyc sources
  パッケージ dnf install -y / dnf update / rpm -q
  サービス   systemctl start|stop|restart|enable|status / journalctl -u 名前 / ss -tlnp
  FW        firewall-cmd --list-all / --add-service=http --permanent / --reload
  SELinux   getenforce / ls -Z / restorecon -Rv / getsebool / setsebool -P
  ストレージ lsblk / blkid / pvcreate / vgcreate / lvcreate / mkfs.xfs / mount -a / df -h / du -sh
  その他     curl -I / ssh / ssh-keygen / mysql / reboot / clear / history
  （↑↓で履歴、Tab でコマンド名とパスを補完）
`;

// ---- 仮想ラボの補助 ----
function newVm(o) { return { name: "", ds: "", guest: "", cpu: 2, mem: 4, disk: 40, thin: true, scsi: "LSI Logic SAS", nicType: "E1000e", pg: "VM Network", fw: "BIOS", cd: "", cdOn: true, nicOn: true, power: "off", mid: null, snaps: [], inst: newInst(), ...o }; }
function syncEsx() { const e = S.virt.esx; const v0 = S.virt.vsw[0]; v0.uplinks = e.nics.slice(); const mg = v0.pgs.find((p) => p.vmk); if (mg) mg.vlan = +e.vlan || 0; const k = S.virt.vmk[0]; k.ip = e.ipMode === "static" ? e.ip : ""; k.mask = e.mask; }
function iscsiRescan() {
  const I = S.virt.iscsi; I.scanned = true;
  const tgt = I.targets.some((t) => /^192\.168\.97\.10(:3260)?$/.test(t));
  if (I.on && tgt && storageNetOk()) { I.luns = [{ id: "naa.600a098038304131", size: 2048, label: "storage01 iSCSI Disk (naa.600a0980383041)" }]; return "LUN が 1 つ見つかりました（2 TB）"; }
  I.luns = [];
  if (!I.on) return "ソフトウェア iSCSI アダプタが無効です";
  if (!tgt) return "ターゲット 192.168.97.10:3260 が登録されていません";
  return "ターゲットに届きません。vmk1 のポートグループ（VLAN 97）と IP（192.168.97.0/24）を確認します";
}
