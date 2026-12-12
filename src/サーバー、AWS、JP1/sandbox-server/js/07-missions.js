// ===== ミッション（目標の自動判定・ヒント・解答例・前提の自動準備） =====
const W = () => S.m.web, D = () => S.m.db;
const P = () => S.phys, V = () => S.virt;
const prof = (m, ip) => m && m.nm.find((p) => !p.master && p.method === "manual" && p.addrs.includes(ip));
const fwHas = (m, s, rt) => m && (rt ? m.fw.run : m.fw.perm).services.includes(s);
const fileHas = (m, p, re) => m && re.test(readF(m, p) || "");
const lvMounted = (m, mnt) => m && m.mounts.some((q) => q.mnt === mnt);
const svcOn = (m, s) => m && SVCactive(m, s) && m.svc[s].enabled;
function fstabOk(m) { return parseFstab(m).every((e) => !e.bad && (e.opts.includes("nofail") || !!resolveFsDev(m, e.spec))); }
function varPct(m) { const mo = m && m.mounts.find((q) => q.mnt === mountOf(m, "/var/log")); if (!mo) return 0; return Math.round((Math.min(mountUsage(m, mo.mnt), m.fsys[mo.dev].size) / m.fsys[mo.dev].size) * 100); }
function richMysql(m, rt) { return m && (rt ? m.fw.run : m.fw.perm).rich.some((r) => /192\.168\.10\.0\/24/.test(r) && (/service name="?mysql/.test(r) || /port port="?3306/.test(r)) && /accept/.test(r)); }
function runAuto(m, cmd, ans = []) {
  if (m.user !== "root" && !m.userStack.length) { m.userStack.push({ user: m.user, cwd: m.cwd }); m.user = "root"; m.cwd = "/root"; }
  m.history.push(cmd);
  let r = shell(m, cmd), i = 0;
  while (r && r.prompt) r = r.prompt.fn(ans[i++] ?? "Passw0rd#2026");
  if (r && r.reboot) bootUp(m);
  return r;
}
const PW = "Passw0rd#2026";

const MISSIONS = [
  // ---------------- 物理 ----------------
  { id: "P-1", group: "物理サーバー", title: "ラックに載せて配線する", ws: "phys", tab: "rack",
    why: "1U サーバーをラックに入れ、電源と LAN を「片方が壊れても止まらない」形でつなぎます。冗長化は配線の時点で決まります。",
    goals: [
      { t: "ラックの空き U を選び、レールで固定した", f: () => !!P().rackU && P().rails },
      { t: "PSU1 と PSU2 を別々の PDU（A 系統・B 系統）につないだ", f: () => !!P().cab.psu1 && !!P().cab.psu2 && P().cab.psu1 !== P().cab.psu2 },
      { t: "NIC1（ens1f0）を SW1、NIC2（ens1f1）を SW2 につないだ", f: () => (PORTS[P().cab.nic1] || {}).sw === "SW1" && (PORTS[P().cab.nic2] || {}).sw === "SW2" },
      { t: "BMC ポートを管理スイッチにつないだ", f: () => (PORTS[P().cab.bmc] || {}).sw === "MGMT" },
      { t: "電源を入れて POST（起動時の自己診断）を通した", f: () => P().power && P().posted },
    ],
    hints: ["PDU は分電盤の系統ごとに分かれています。2 本とも同じ PDU だと、その系統の停電で両方止まります。", "NIC を同じスイッチに 2 本つなぐと、スイッチ故障で両方切れます。SW1 と SW2 に分けます。", "BMC（iDRAC / iLO など）は業務 LAN とは別の管理ネットワークへ。OS が止まっていても遠隔操作できる入口です。"],
    solve() { Object.assign(P(), { rackU: "U20", rails: true, power: true, posted: true }); Object.assign(P().cab, { psu1: "PDU-A", psu2: "PDU-B", nic1: "SW1 Gi1/0/11", nic2: "SW2 Gi1/0/11", bmc: "管理SW Gi1/0/5" }); } },
  { id: "P-2", group: "物理サーバー", title: "BMC に管理 IP を設定する", ws: "phys", tab: "bmc", needs: ["P-1"],
    why: "BMC に管理用の IP を付けると、データセンターに行かなくても電源操作・画面操作・ISO のマウントができるようになります。",
    goals: [
      { t: "IP 192.168.99.11 / マスク 255.255.255.0 を設定した", f: () => P().bmc.ip === "192.168.99.11" && P().bmc.mask === "255.255.255.0" },
      { t: "ゲートウェイ 192.168.99.1 を設定した", f: () => P().bmc.gw === "192.168.99.1" },
      { t: "NTP サーバー 192.168.10.123 を設定した（ログの時刻をそろえる）", f: () => P().bmc.ntp === "192.168.10.123" },
      { t: "初期パスワードを変更した", f: () => P().bmc.pwChanged },
    ],
    hints: ["管理セグメントは VLAN 99（192.168.99.0/24）、ゲートウェイは .1 です。", "BMC の初期パスワードは機種ごとに公開されていたり、本体のラベルに書いてあります。そのまま使わないのが鉄則です。"],
    solve() { Object.assign(P().bmc, { ip: "192.168.99.11", mask: "255.255.255.0", gw: "192.168.99.1", ntp: "192.168.10.123", pwChanged: true }); } },
  { id: "P-3", group: "物理サーバー", title: "BIOS（UEFI）を設定する", ws: "phys", tab: "bios", needs: ["P-2"],
    why: "OS を入れる前に、起動方式・セキュリティ・性能・停電後の動きを決めます。後から変えると OS の入れ直しになる項目もあります。",
    goals: [
      { t: "起動モードを UEFI にした", f: () => P().bios.bootMode === "UEFI" },
      { t: "セキュアブートを有効にした", f: () => P().bios.secureBoot === "有効" },
      { t: "電源プロファイルをパフォーマンスにした", f: () => P().bios.profile === "パフォーマンス" },
      { t: "停電復旧後の動作を「前回の状態」にした", f: () => P().bios.acRecovery === "前回の状態に戻す" },
      { t: "最初の起動デバイスを仮想メディア（BMC の ISO）にした（OS を入れたあとは内蔵ディスクに戻して OK）", f: () => P().bios.firstBoot === "仮想メディア（BMC）" || P().booted },
      { t: "保存して再起動した", f: () => P().bios.saved },
      { t: "★ 仮想化支援（VT-x）も有効にした（KVM などを動かすなら必須）", f: () => P().bios.vt === "有効", opt: true },
    ],
    hints: ["起動モードは OS のインストール前に決めます。UEFI で入れた OS をレガシー BIOS では起動できません。", "セキュアブートは署名のないブートローダーを止める仕組みです。Rocky Linux は署名付き（shim）なので有効のまま入れられます。", "「前回の状態」にしておくと、停電から戻ったときに動いていたサーバーだけが自動で起動します。"],
    solve() { Object.assign(P().bios, { bootMode: "UEFI", secureBoot: "有効", profile: "パフォーマンス", acRecovery: "前回の状態に戻す", firstBoot: "仮想メディア（BMC）", vt: "有効", saved: true }); } },
  { id: "P-4", group: "物理サーバー", title: "RAID を組む", ws: "phys", tab: "raid", needs: ["P-3"],
    why: "OS 用とデータ用でディスクを分け、用途に合う RAID レベルを選びます。ホットスペアがあると、故障したときに自動で作り直しが始まります。",
    goals: [
      { t: "VD0：ディスク 0・1 で RAID1（OS 用）を作った", f: () => P().raid.vds.some((v) => v.level === "RAID1" && v.slots.join() === "0,1") },
      { t: "VD1：ディスク 2・3・4 で RAID5（データ用）を作った", f: () => P().raid.vds.some((v) => v.level === "RAID5" && v.slots.join() === "2,3,4") },
      { t: "ディスク 5 をホットスペアにした", f: () => P().raid.hs === 5 || P().raid.rebuilt },
      { t: "どちらの VD も書き込みポリシーをライトバックにした", f: () => P().raid.vds.length >= 2 && P().raid.vds.every((v) => v.wb) },
      { t: "起動ディスクを VD0 にした", f: () => P().raid.boot === "VD0" },
      { t: "★ ディスクを 1 本故障させ、ホットスペアで再構築されるのを見た", f: () => P().raid.rebuilt, opt: true },
    ],
    hints: ["RAID1 は 2 本で鏡写し（容量は 1 本分）。RAID5 は 3 本以上で、1 本分をパリティに使います。", "ライトバックは書き込みをコントローラーのキャッシュで受けるので速くなります。キャッシュを守るバッテリー／フラッシュがあることが前提です。", "起動ディスクを指定しないと、データ用の VD に OS を入れてしまう事故が起きやすくなります。"],
    solve() { const r = P().raid; r.vds = [{ name: "VD0", level: "RAID1", slots: [0, 1], cap: vdCap("RAID1", [0, 1]), wb: true }, { name: "VD1", level: "RAID5", slots: [2, 3, 4], cap: vdCap("RAID5", [2, 3, 4]), wb: true }]; r.disks.forEach((d) => (d.state = d.slot === 5 ? "ホットスペア" : "オンライン")); r.hs = 5; r.boot = "VD0"; } },
  { id: "P-5", group: "物理サーバー", title: "OS（Rocky Linux 9）をインストールする", ws: "phys", tab: "inst", needs: ["P-4"],
    why: "BMC の仮想メディアで ISO をつなぎ、インストーラーで最小構成を入れます。/var を分けておくと、ログがあふれても OS 全体は止まりにくくなります。",
    goals: [
      { t: "BMC の仮想メディアに ISO をマウントして起動した", f: () => P().bmc.iso && ["inst", "done", "booted"].includes(P().inst.stage) || P().booted },
      { t: "タイムゾーンを Asia/Tokyo にした", f: () => P().inst.tz === "Asia/Tokyo" },
      { t: "ソフトウェアを「最小限のインストール」にした", f: () => P().inst.soft === "最小限のインストール" },
      { t: "インストール先を VD0 にして、/var を別パーティションにした", f: () => P().inst.dest === "VD0" && P().inst.part === "custom" && P().inst.parts.some((x) => x.mnt === "/var") },
      { t: "管理者（wheel）ユーザーを作り、root の SSH パスワードログインは許可しない", f: () => !!P().inst.user.name && P().inst.user.admin && (P().inst.rootLock || !P().inst.rootSsh) },
      { t: "インストール後、内蔵ディスクから OS が起動した", f: () => P().booted && !!W() },
    ],
    hints: ["インストール先に VD1（データ用）を選ばないよう注意。容量の大きい方が上に出ることがあります。", "最小限のインストールは GUI なし。必要なものだけ後から dnf で足すと、更新対象も攻撃面も小さくなります。", "インストール後に ISO をつないだまま・起動順が仮想メディアのままだと、再起動でまたインストーラーが立ち上がります。"],
    solve() { const I = P().inst; P().bmc.iso = true; Object.assign(I, { tz: "Asia/Tokyo", soft: "最小限のインストール", dest: "VD0", part: "custom", rootLock: true, rootSsh: false, user: { name: "admin01", pw: PW, admin: true } }); I.parts = [{ mnt: "/boot/efi", size: 0.6 }, { mnt: "/boot", size: 1 }, { mnt: "/", size: 50 }, { mnt: "/var", size: 20 }, { mnt: "/home", size: 10 }, { mnt: "swap", size: 8 }]; physInstall(); I.stage = "booted"; P().bmc.iso = false; P().bios.firstBoot = "内蔵ディスク（RAID）"; P().booted = true; bootUp(W()); S.termMid = "web"; } },
  // ---------------- 仮想 ----------------
  { id: "V-1", group: "仮想サーバー", title: "ESXi の管理ネットワークを設定する", ws: "virt", tab: "dcui",
    why: "ESXi を入れた直後は DHCP で、NIC も 1 本だけです。DCUI（本体コンソールの黄色い画面）で管理 IP を固定し、2 本の NIC で冗長にします。",
    goals: [
      { t: "管理用 NIC に vmnic0 と vmnic1 の 2 本を選んだ", f: () => ["vmnic0", "vmnic1"].every((n) => V().esx.nics.includes(n)) && V().esx.nics.length === 2 },
      { t: "VLAN ID 99 を設定した", f: () => +V().esx.vlan === 99 },
      { t: "固定 IP 192.168.99.21/24、ゲートウェイ 192.168.99.1", f: () => V().esx.ipMode === "static" && V().esx.ip === "192.168.99.21" && V().esx.mask === "255.255.255.0" && V().esx.gw === "192.168.99.1" },
      { t: "DNS 192.168.10.53 とホスト名 esx01 を設定した", f: () => V().esx.dns1 === "192.168.10.53" && /^esx01(\.lab\.local)?$/.test(V().esx.hostname) },
      { t: "「Test Management Network」がすべて OK だった", f: () => V().esx.tested === true && esxMgmtOk() },
      { t: "Host Client で NTP（192.168.10.123）を設定し、サービスを起動した", f: () => V().esx.ntp === "192.168.10.123" && V().esx.ntpOn },
    ],
    hints: ["物理配線表を見ます。vmnic0/1 は管理スイッチのトランクポート（VLAN 99 を通す）、vmnic2/3 は業務スイッチです。", "VLAN ID を入れないとタグなしで送るので、トランクポートの先では VLAN 99 に入れません。", "テストの 3 つ目（名前解決）は、DNS に登録されている esx01.lab.local = 192.168.99.21 と一致しないと失敗します。"],
    solve() { Object.assign(V().esx, { nics: ["vmnic0", "vmnic1"], vlan: 99, ipMode: "static", ip: "192.168.99.21", mask: "255.255.255.0", gw: "192.168.99.1", dns1: "192.168.10.53", dns2: "192.168.10.54", hostname: "esx01.lab.local", tested: true, ntp: "192.168.10.123", ntpOn: true }); syncEsx(); } },
  { id: "V-2", group: "仮想サーバー", title: "VM 用の仮想スイッチを作る", ws: "virt", tab: "net", needs: ["V-1"],
    why: "VM の通信は管理用と分けます。業務スイッチにつながる vmnic2/3 で vSwitch1 を作り、VLAN ごとにポートグループを用意します（VST：ESXi がタグを付ける方式）。",
    goals: [
      { t: "vSwitch1 を作り、アップリンクに vmnic2 と vmnic3 を入れた", f: () => { const v = V().vsw.find((x) => x.name === "vSwitch1"); return !!v && ["vmnic2", "vmnic3"].every((n) => v.uplinks.includes(n)); } },
      { t: "vSwitch1 にポートグループ VM-VLAN10（VLAN 10）を作った", f: () => { const p = pgFind("VM-VLAN10"); return !!p && p.vs.name === "vSwitch1" && p.vlan === 10; } },
      { t: "vSwitch1 にポートグループ VM-VLAN20（VLAN 20）を作った", f: () => { const p = pgFind("VM-VLAN20"); return !!p && p.vs.name === "vSwitch1" && p.vlan === 20; } },
    ],
    hints: ["アップリンクを 2 本入れると NIC チーミングになり、片方のケーブルが抜けても通信が続きます。", "ポートグループの VLAN ID は、物理スイッチのトランクで許可されている VLAN（10・20・97）の中から使います。"],
    solve() { const vs = V().vsw.find((x) => x.name === "vSwitch1") || (V().vsw.push({ name: "vSwitch1", uplinks: [], pgs: [] }), V().vsw[V().vsw.length - 1]); vs.uplinks = ["vmnic2", "vmnic3"]; for (const [n, vl] of [["VM-VLAN10", 10], ["VM-VLAN20", 20]]) if (!pgFind(n)) vs.pgs.push({ name: n, vlan: vl }); } },
  { id: "V-3", group: "仮想サーバー", title: "iSCSI ストレージをつなぎ、データストアを作る", ws: "virt", tab: "storage", needs: ["V-2"],
    why: "共有ストレージに VM を置くと、vMotion や HA が使えるようになります。iSCSI 専用の VMkernel ポート（VLAN 97）を作り、ターゲットを登録して LUN を見つけます。",
    goals: [
      { t: "vSwitch1 に VLAN 97 のポートグループ（例：IP-Storage）を作った", f: () => V().vsw.some((v) => v.name === "vSwitch1" && v.pgs.some((p) => p.vlan === 97)) },
      { t: "VMkernel アダプタ vmk1 を作り、IP 192.168.97.21/24 を付けた", f: () => storageNetOk() && V().vmk.find((v) => v.name === "vmk1").ip === "192.168.97.21" },
      { t: "ソフトウェア iSCSI アダプタを有効にした", f: () => V().iscsi.on },
      { t: "動的ターゲット 192.168.97.10:3260 を追加して再スキャンし、LUN が見えた", f: () => V().iscsi.luns.length > 0 },
      { t: "LUN に VMFS6 のデータストア DS-GEN01 を作った", f: () => V().ds.some((d) => d.name === "DS-GEN01" && d.type === "VMFS6" && /iSCSI/.test(d.dev)) },
    ],
    hints: ["iSCSI は IP で SCSI を運ぶので、ストレージ用のネットワーク（VLAN 97）に ESXi の IP（VMkernel）が必要です。", "再スキャンしても LUN が出ないときは、vmk1 の VLAN・IP・ターゲットのアドレスを順に確認します。"],
    solve() { const vs = V().vsw.find((x) => x.name === "vSwitch1"); if (!vs.pgs.some((p) => p.vlan === 97)) vs.pgs.push({ name: "IP-Storage", vlan: 97 }); if (!V().vmk.some((k) => k.name === "vmk1")) V().vmk.push({ name: "vmk1", pg: vs.pgs.find((p) => p.vlan === 97).name, ip: "192.168.97.21", mask: "255.255.255.0", svc: ["iSCSI"] }); V().iscsi.on = true; V().iscsi.targets = ["192.168.97.10:3260"]; iscsiRescan(); if (!V().ds.some((d) => d.name === "DS-GEN01")) V().ds.push({ name: "DS-GEN01", size: 2048, type: "VMFS6", dev: "storage01 iSCSI Disk (naa.600a0980383041)", files: [] }); } },
  { id: "V-4", group: "仮想サーバー", title: "DB 用の VM を作る", ws: "virt", tab: "vms", needs: ["V-3"],
    why: "VM はファイルの集まり（.vmx・.vmdk）です。用途に合うリソースと、性能の良い準仮想化デバイス（PVSCSI・VMXNET3）を選びます。",
    goals: [
      { t: "ISO（Rocky-9.4-x86_64-minimal.iso）を DS-GEN01 にアップロードした", f: () => V().ds.some((d) => d.name === "DS-GEN01" && d.files.includes("iso/Rocky-9.4-x86_64-minimal.iso")) },
      { t: "VM 名 db01、置き場所 DS-GEN01、ゲスト OS は RHEL 9（64 ビット）", f: () => { const v = V().vms.find((x) => x.name === "db01"); return !!v && v.ds === "DS-GEN01" && /Red Hat Enterprise Linux 9/.test(v.guest); } },
      { t: "vCPU 2・メモリ 4GB・ディスク 40GB（シン）", f: () => { const v = V().vms.find((x) => x.name === "db01"); return !!v && v.cpu === 2 && v.mem === 4 && v.disk === 40 && v.thin; } },
      { t: "SCSI は VMware 準仮想化（PVSCSI）、NIC は VMXNET 3 を VM-VLAN20 に", f: () => { const v = V().vms.find((x) => x.name === "db01"); return !!v && v.scsi === "VMware 準仮想化" && v.nicType === "VMXNET 3" && v.pg === "VM-VLAN20"; } },
      { t: "ファームウェアを EFI にし、CD/DVD に ISO をつないだ", f: () => { const v = V().vms.find((x) => x.name === "db01"); return !!v && v.fw === "EFI" && v.cd === "[DS-GEN01] iso/Rocky-9.4-x86_64-minimal.iso"; } },
    ],
    hints: ["シンプロビジョニングは使った分だけ容量を消費します。データストアの空きが足りなくならないよう監視が必要です。", "PVSCSI と VMXNET3 は仮想化専用の高性能デバイスです。Rocky Linux 9 には標準でドライバーがあります。", "DB は VLAN 20（192.168.20.0/24）に置く設計です。"],
    solve() { const ds = V().ds.find((d) => d.name === "DS-GEN01"); if (!ds.files.includes("iso/Rocky-9.4-x86_64-minimal.iso")) ds.files.push("iso/Rocky-9.4-x86_64-minimal.iso"); if (!V().vms.some((v) => v.name === "db01")) V().vms.push(newVm({ name: "db01", ds: "DS-GEN01", guest: "Red Hat Enterprise Linux 9 (64 ビット)", cpu: 2, mem: 4, disk: 40, thin: true, scsi: "VMware 準仮想化", nicType: "VMXNET 3", pg: "VM-VLAN20", fw: "EFI", cd: "[DS-GEN01] iso/Rocky-9.4-x86_64-minimal.iso" })); } },
  { id: "V-5", group: "仮想サーバー", title: "VM にゲスト OS を入れる", ws: "virt", tab: "vms", needs: ["V-4"],
    why: "VM の電源を入れ、コンソールからインストーラーを操作します。物理と同じ手順ですが、ディスクやNIC の名前（sda / ens192）が仮想デバイスになります。",
    goals: [
      { t: "db01 の電源を入れ、コンソールでインストーラーを起動した", f: () => { const v = V().vms.find((x) => x.name === "db01"); return !!v && (v.inst.stage !== "off" || !!D()); } },
      { t: "ホスト名 db01・タイムゾーン Asia/Tokyo・最小限のインストール", f: () => { const v = V().vms.find((x) => x.name === "db01"); return !!v && /^db01(\.lab\.local)?$/.test(v.inst.hostname) && v.inst.tz === "Asia/Tokyo" && v.inst.soft === "最小限のインストール"; } },
      { t: "管理者（wheel）ユーザーを作った", f: () => { const v = V().vms.find((x) => x.name === "db01"); return !!v && !!v.inst.user.name && v.inst.user.admin; } },
      { t: "インストール後、ISO を外して OS が起動した", f: () => { const v = V().vms.find((x) => x.name === "db01"); return !!D() && !!v && v.power === "on" && !v.cdOn; } },
    ],
    hints: ["インストール先は「VMware Virtual disk 40GiB」の 1 本だけです。", "VMware 上では open-vm-tools が自動で入ります。vCenter から IP やシャットダウンを扱えるようになります。"],
    solve() { const v = V().vms.find((x) => x.name === "db01"); Object.assign(v.inst, { tz: "Asia/Tokyo", soft: "最小限のインストール", dest: "sda", part: "auto", hostname: "db01", rootLock: true, user: { name: "admin01", pw: PW, admin: true } }); v.power = "on"; vmInstall(v, v.inst); v.inst.stage = "booted"; v.cdOn = false; } },
  { id: "V-6", group: "仮想サーバー", title: "スナップショットで元に戻す", ws: "virt", tab: "vms", needs: ["V-5"],
    why: "作業前にスナップショットを取れば、失敗してもその時点に戻せます。ただしバックアップではなく、残すほど差分ファイルが育って性能と容量を圧迫します。",
    goals: [
      { t: "db01 のスナップショットを取った", f: () => !!S.track.snapTaken },
      { t: "スナップショット後に、ターミナルで何か変更した（例：touch /root/test.txt）", f: () => !!S.track.snapChanged },
      { t: "スナップショットに戻し、変更が消えたのを確かめた", f: () => !!S.track.snapReverted },
      { t: "作業が終わったのでスナップショットを削除した", f: () => !!S.track.snapDeleted },
    ],
    hints: ["「仮想マシンのメモリを含める」をオフにして戻すと、VM は電源オフの状態に戻ります。", "スナップショットの削除は「元に戻せなくする」操作ではなく、差分をディスクに書き戻して統合する操作です。"],
    solve() { const v = V().vms.find((x) => x.name === "db01"); snapTake(v, "before-change", false); runAuto(D(), "touch /root/test.txt"); S.track.snapChanged = true; snapRevert(v, v.snaps.length - 1); v.power = "on"; bootUp(D()); v.snaps = []; S.track.snapDeleted = true; } },
  // ---------------- Linux 構築 ----------------
  { id: "L-1", group: "Linux 構築", title: "ホスト名と固定 IP を設定する", mid: "web", needs: ["P-5"],
    why: "サーバーは DHCP ではなく固定 IP で使います。NetworkManager の接続プロファイルに書けば、再起動しても設定が残ります。",
    goals: [
      { t: "ホスト名を tky-web01 にした（/etc/hostname に保存）", f: () => !!W() && (readF(W(), "/etc/hostname") || "").trim() === "tky-web01" },
      { t: "192.168.10.11/24・GW 192.168.10.1・DNS 192.168.10.53 をプロファイルに設定した", f: () => { const p = prof(W(), "192.168.10.11/24"); return !!p && p.gw === "192.168.10.1" && p.dns.includes("192.168.10.53"); } },
      { t: "プロファイルを有効にして、IP がインターフェースに付いた", f: () => !!W() && myAddrs(W()).some((a) => a.ip === "192.168.10.11" && ifVlan(W(), a.ifn) === 10) },
      { t: "ゲートウェイに ping が通った", f: () => !!W() && !!W().track.pingGw },
      { t: "★ ens1f0 と ens1f1 で bond0（active-backup）を作り、IP を bond0 に移した", f: () => !!W() && W().nm.some((p) => p.type === "bond" && /active-backup|mode=1/.test(p.bondOpts) && p.addrs.includes("192.168.10.11/24")) && W().nm.filter((p) => p.master === "bond0").length === 2 && myAddrs(W()).some((a) => a.ifn === "bond0"), opt: true },
    ],
    hints: ["root をロックしてインストールしたので、ログインしているのは作成したユーザーです。プロンプトが $ なら sudo -i で root になります（# に変わる）。", "プロファイル名は nmcli con show で確認します（インストール直後は NIC 名と同じ ens1f0）。", "nmcli con mod で書き換えただけでは反映されません。nmcli con up で有効にします。", "ip addr add で付けた IP は一時的で、再起動すると消えます。", "★ bond は nmcli con add type bond と、type ethernet ... master bond0 の 2 種類で作ります。"],
    cmds: ["sudo -i", "hostnamectl set-hostname tky-web01", "nmcli con show", "nmcli con mod ens1f0 ipv4.method manual ipv4.addresses 192.168.10.11/24 ipv4.gateway 192.168.10.1 ipv4.dns 192.168.10.53", "nmcli con up ens1f0", "ip -br a", "ip r", "ping -c 3 192.168.10.1", "nmcli con add type bond con-name bond0 ifname bond0 bond.options \"mode=active-backup,miimon=100\" ipv4.method manual ipv4.addresses 192.168.10.11/24 ipv4.gateway 192.168.10.1 ipv4.dns 192.168.10.53", "nmcli con add type ethernet con-name bond0-p1 ifname ens1f0 master bond0", "nmcli con add type ethernet con-name bond0-p2 ifname ens1f1 master bond0", "nmcli con up bond0", "cat /proc/net/bonding/bond0"],
    solve() { const m = W(); ["hostnamectl set-hostname tky-web01", "nmcli con mod ens1f0 ipv4.method manual ipv4.addresses 192.168.10.11/24 ipv4.gateway 192.168.10.1 ipv4.dns 192.168.10.53", "nmcli con up ens1f0", "ping -c 3 192.168.10.1"].forEach((c) => runAuto(m, c)); } },
  { id: "L-2", group: "Linux 構築", title: "タイムゾーンと時刻同期（chrony）", mid: "web", needs: ["L-1"],
    why: "ログの時刻がずれていると、障害の調査で機器をまたいだ突き合わせができません。社内の NTP サーバーに合わせます。",
    goals: [
      { t: "タイムゾーンを Asia/Tokyo にした", f: () => !!W() && W().tz === "Asia/Tokyo" },
      { t: "/etc/chrony.conf に server 192.168.10.123 iburst を書いた", f: () => fileHas(W(), "/etc/chrony.conf", /^\s*server\s+(192\.168\.10\.123|ntp1\.lab\.local)\b/m) },
      { t: "chronyd を再起動して、同期できた（^* が付く）", f: () => !!W() && chronySynced(W()) },
      { t: "★ 届かないインターネットの pool 行をコメントアウトした", f: () => !fileHas(W(), "/etc/chrony.conf", /^\s*pool\s/m), opt: true },
    ],
    hints: ["設定ファイルを変えたら systemctl restart chronyd で読み直させます。", "chronyc sources の行頭が ^* なら、その時刻源に同期しています。^? は届いていない印です。"],
    cmds: ["timedatectl set-timezone Asia/Tokyo", "timedatectl", "vi /etc/chrony.conf", "sed -i 's/^pool /#pool /' /etc/chrony.conf", "echo 'server 192.168.10.123 iburst' >> /etc/chrony.conf", "systemctl restart chronyd", "chronyc sources"],
    solve() { ["timedatectl set-timezone Asia/Tokyo", "sed -i 's/^pool /#pool /' /etc/chrony.conf", "echo 'server 192.168.10.123 iburst' >> /etc/chrony.conf", "systemctl restart chronyd"].forEach((c) => runAuto(W(), c)); } },
  { id: "L-3", group: "Linux 構築", title: "運用ユーザーと sudo", mid: "web", needs: ["P-5"],
    why: "普段は個人のユーザーで入り、必要なときだけ sudo で root 権限を使います。誰が何をしたかが /var/log/secure に残ります。",
    goals: [
      { t: "ユーザー ops01 を作り、パスワードを設定した", f: () => !!W() && !!W().users.ops01 && W().users.ops01.pw },
      { t: "ops01 を wheel グループに入れた", f: () => !!W() && inGroup(W(), "ops01", "wheel") && W().users.ops01 },
      { t: "su - ops01 で切り替えた", f: () => !!W() && (W().track.su || []).includes("ops01") },
      { t: "ops01 のまま sudo whoami を実行し、root と表示された", f: () => !!W() && (W().track.sudoOk || []).includes("ops01") },
    ],
    hints: ["usermod -aG の -a を忘れると、ほかの補助グループから外れてしまいます。", "wheel に入れる前に sudo すると「sudoers ファイル内にありません」と拒否され、その記録もログに残ります。", "ops01 から root に戻るには exit です。"],
    cmds: ["useradd ops01", "passwd ops01", "usermod -aG wheel ops01", "id ops01", "su - ops01", "sudo whoami", "exit", "sudo tail /var/log/secure"],
    solve() { const m = W(); ["useradd ops01", "passwd ops01", "usermod -aG wheel ops01", "su - ops01", "sudo whoami", "exit"].forEach((c) => runAuto(m, c, [PW, PW])); } },
  { id: "L-4", group: "Linux 構築", title: "SSH で root ログインを禁止する", mid: "web", needs: ["L-3"],
    why: "root は名前が知られているので、総当たり攻撃の的になります。ログインは個人ユーザーに限り、root を直接使えなくします。",
    goals: [
      { t: "有効な設定が PermitRootLogin no になった", f: () => !!W() && sshdEffective(W()).permitrootlogin === "no" },
      { t: "sshd -t で文法チェックをした", f: () => !!W() && !!W().track.sshdT },
      { t: "sshd を再起動して反映した", f: () => !!W() && SVCactive(W(), "sshd") && (W().sshdCfg || {}).permitrootlogin === "no" },
      { t: "ssh root@localhost が拒否されるのを確かめた", f: () => !!W() && !!W().track.rootDenied },
    ],
    hints: ["sshd_config の先頭にある Include の行で、/etc/ssh/sshd_config.d/*.conf が先に読まれます。sshd は最初に見つけた値を使います。", "sshd -T で「実際に有効な値」を確認できます。", "設定ミスで sshd が起動しなくなると遠隔から入れなくなります。再起動の前に必ず sshd -t。"],
    cmds: ["ls /etc/ssh/sshd_config.d/", "grep -i permitrootlogin /etc/ssh/sshd_config /etc/ssh/sshd_config.d/*.conf", "vi /etc/ssh/sshd_config", "sshd -t", "sshd -T | grep -i permitrootlogin", "systemctl restart sshd", "ssh root@localhost"],
    solve() { ["rm -f /etc/ssh/sshd_config.d/01-permitrootlogin.conf", "sed -i 's/^#PermitRootLogin prohibit-password/PermitRootLogin no/' /etc/ssh/sshd_config", "sshd -t", "systemctl restart sshd", "ssh root@localhost"].forEach((c) => runAuto(W(), c)); } },
  { id: "L-5", group: "Linux 構築", title: "firewalld で必要なポートだけ開ける", mid: "web", needs: ["L-1"],
    why: "Web サーバーとして HTTP/HTTPS を開け、使わない Cockpit（9090 番）は閉じます。--permanent と --reload の関係がポイントです。",
    goals: [
      { t: "http と https を永続設定に追加した", f: () => fwHas(W(), "http") && fwHas(W(), "https") },
      { t: "使わない cockpit を永続設定から外した", f: () => !!W() && !fwHas(W(), "cockpit") },
      { t: "ssh は残したまま（自分を締め出さない）", f: () => fwHas(W(), "ssh") && fwHas(W(), "ssh", true) },
      { t: "--reload で実行中の設定にも反映した", f: () => fwHas(W(), "http", true) && fwHas(W(), "https", true) && !fwHas(W(), "cockpit", true) },
    ],
    hints: ["--permanent を付けると保存されるだけで、今の動作には効きません。最後に --reload します。", "--permanent を付けずに追加すると、今だけ効いて再起動で消えます。"],
    cmds: ["firewall-cmd --list-all", "firewall-cmd --permanent --add-service=http --add-service=https", "firewall-cmd --permanent --remove-service=cockpit", "firewall-cmd --reload", "firewall-cmd --list-services"],
    solve() { ["firewall-cmd --permanent --add-service=http --add-service=https --remove-service=cockpit", "firewall-cmd --reload"].forEach((c) => runAuto(W(), c)); } },
  { id: "L-6", group: "Linux 構築", title: "データ用ディスクを LVM で /data にマウント", mid: "web", needs: ["P-5"],
    why: "データ用 VD（sdb）を LVM にしておくと、あとからディスクを足して広げられます。/etc/fstab に書いて起動時に自動でマウントします。",
    goals: [
      { t: "/dev/sdb を PV にして、VG datavg を作った", f: () => !!W() && (W().lvm.pvs["/dev/sdb"] || {}).vg === "datavg" },
      { t: "LV datalv を空き全部（100%FREE）で作った", f: () => !!W() && !!W().lvm.lvs["datavg/datalv"] && Math.abs(vgSize(W(), "datavg") - vgUsed(W(), "datavg")) < 0.01 },
      { t: "XFS でフォーマットした", f: () => !!W() && (W().fsys["/dev/mapper/datavg-datalv"] || {}).type === "xfs" },
      { t: "/etc/fstab に /data の行を書き、mount -a で確かめた", f: () => !!W() && parseFstab(W()).some((e) => e.mnt === "/data" && resolveFsDev(W(), e.spec) === "/dev/mapper/datavg-datalv") && lvMounted(W(), "/data") && (W().track.mountA || {}).ok },
    ],
    hints: ["順番は PV → VG → LV → ファイルシステム → マウントポイント → fstab。", "fstab に書いたら mount -a でエラーが出ないか確かめます。書き間違いのまま再起動すると、起動が緊急モードで止まります（T-3）。", "fstab には blkid で調べた UUID= でも、/dev/mapper/datavg-datalv でも書けます。"],
    cmds: ["lsblk", "pvcreate /dev/sdb", "vgcreate datavg /dev/sdb", "lvcreate -n datalv -l 100%FREE datavg", "mkfs.xfs /dev/datavg/datalv", "mkdir /data", "blkid /dev/datavg/datalv", "echo '/dev/mapper/datavg-datalv /data xfs defaults 0 0' >> /etc/fstab", "systemctl daemon-reload", "mount -a", "df -h /data"],
    solve() { ["pvcreate /dev/sdb", "vgcreate datavg /dev/sdb", "lvcreate -n datalv -l 100%FREE datavg", "mkfs.xfs /dev/datavg/datalv", "mkdir -p /data", "echo '/dev/mapper/datavg-datalv /data xfs defaults 0 0' >> /etc/fstab", "systemctl daemon-reload", "mount -a"].forEach((c) => runAuto(W(), c)); } },
  { id: "L-7", group: "Linux 構築", title: "Web サーバー（Apache）を公開する", mid: "web", needs: ["L-5"],
    why: "パッケージを入れ、自動起動を有効にし、ページを置き、最後に「外から」見えるかで確かめます。自分の中で見えても、外から見えるとは限りません。",
    goals: [
      { t: "httpd をインストールした", f: () => !!W() && W().pkgs.includes("httpd") },
      { t: "httpd を起動し、自動起動も有効にした", f: () => svcOn(W(), "httpd") },
      { t: "/var/www/html/index.html に「tky-web01」を含むページを置いた", f: () => fileHas(W(), "/var/www/html/index.html", /tky-web01/) },
      { t: "サーバー自身で curl -I http://localhost/ が 200 OK", f: () => !!W() && !!W().track.curlLocal },
      { t: "クライアント PC（192.168.10.100）から表示できた", f: () => !!(S.track.client && S.track.client.ok) },
    ],
    hints: ["dnf はリポジトリ（インターネット）に届く必要があります。DNS とゲートウェイが設定済みか確認します。", "systemctl enable --now で、自動起動の有効化と起動を一度にできます。", "クライアントから見えないときは、ファイアウォール（L-5）を確認します。"],
    cmds: ["dnf install -y httpd", "systemctl enable --now httpd", "echo '<h1>tky-web01</h1>' > /var/www/html/index.html", "curl -I http://localhost/", "ss -tlnp"],
    client: true,
    solve() { ["dnf install -y httpd", "systemctl enable --now httpd", "echo '<h1>tky-web01</h1>' > /var/www/html/index.html", "curl -I http://localhost/"].forEach((c) => runAuto(W(), c)); clientCheck(); } },
  { id: "L-8", group: "Linux 構築", title: "DB サーバー（MariaDB）を作る", mid: "db", needs: ["V-5"],
    why: "3 層構成の DB 層です。初期状態の危ない設定を消し、アプリ用のユーザーを「Web サーバーのセグメントからだけ」入れるようにします。",
    goals: [
      { t: "db01 に 192.168.20.31/24・GW 192.168.20.1・DNS 192.168.10.53 を設定して有効にした", f: () => { const p = prof(D(), "192.168.20.31/24"); return !!p && p.gw === "192.168.20.1" && p.dns.includes("192.168.10.53") && myAddrs(D()).some((a) => a.ip === "192.168.20.31" && ifVlan(D(), a.ifn) === 20); } },
      { t: "mariadb-server を入れ、起動と自動起動を有効にした", f: () => svcOn(D(), "mariadb") },
      { t: "mysql_secure_installation で匿名ユーザーと test DB を消した", f: () => !!D() && !!D().mysql && D().mysql.secured },
      { t: "DB shop と、ユーザー 'app'@'192.168.10.%'（パスワード付き・shop の権限）を作った", f: () => { const my = D() && D().mysql; return !!my && !!my.dbs.shop && my.users.some((u) => u.user === "app" && u.host === "192.168.10.%" && u.pw) && my.grants.some((g) => g.user === "app" && g.host === "192.168.10.%" && g.db === "shop"); } },
      { t: "shop にテーブルを作り、データを 1 行以上入れた", f: () => { const my = D() && D().mysql; return !!my && !!my.dbs.shop && Object.values(my.dbs.shop.tables).some((t) => t.rows.length > 0); } },
      { t: "firewalld で 3306 番を 192.168.10.0/24 からだけ許可した（rich rule・永続・反映済み）", f: () => richMysql(D()) && richMysql(D(), true) && !fwHas(D(), "mysql") && !fwHas(D(), "mysql", true) },
    ],
    hints: ["db01 の NIC は ens192（VMXNET3）。nmcli con show でプロファイル名を確認します。", "MariaDB の root はインストール直後、OS の root からならパスワードなし（unix_socket）で入れます。", "ユーザーは 'ユーザー名'@'接続元' の組で1つです。'app'@'localhost' と 'app'@'192.168.10.%' は別物です。", "--add-service=mysql だと全アドレスに開きます。接続元を絞るときは rich rule を使います。"],
    cmds: ["nmcli con mod ens192 ipv4.method manual ipv4.addresses 192.168.20.31/24 ipv4.gateway 192.168.20.1 ipv4.dns 192.168.10.53", "nmcli con up ens192", "dnf install -y mariadb-server", "systemctl enable --now mariadb", "mysql_secure_installation", "mysql", "CREATE DATABASE shop;", "CREATE USER 'app'@'192.168.10.%' IDENTIFIED BY 'AppPass#2026';", "GRANT ALL PRIVILEGES ON shop.* TO 'app'@'192.168.10.%';", "FLUSH PRIVILEGES;", "USE shop;", "CREATE TABLE items (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50), price INT);", "INSERT INTO items (name, price) VALUES ('keyboard', 4800), ('mouse', 2200);", "SELECT * FROM items;", "exit", "firewall-cmd --permanent --add-rich-rule='rule family=\"ipv4\" source address=\"192.168.10.0/24\" service name=\"mysql\" accept'", "firewall-cmd --reload"],
    solve() { const m = D(); ["nmcli con mod ens192 ipv4.method manual ipv4.addresses 192.168.20.31/24 ipv4.gateway 192.168.20.1 ipv4.dns 192.168.10.53", "nmcli con up ens192", "dnf install -y mariadb-server", "systemctl enable --now mariadb"].forEach((c) => runAuto(m, c)); runAuto(m, "mysql_secure_installation", ["", "n", "Y", "DbRoot#2026", "DbRoot#2026", "Y", "Y", "Y", "Y"]); runAuto(m, `mysql -e "CREATE DATABASE shop; CREATE USER 'app'@'192.168.10.%' IDENTIFIED BY 'AppPass#2026'; GRANT ALL PRIVILEGES ON shop.* TO 'app'@'192.168.10.%'; FLUSH PRIVILEGES; USE shop; CREATE TABLE items (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50), price INT); INSERT INTO items (name, price) VALUES ('keyboard', 4800), ('mouse', 2200);"`); ["firewall-cmd --permanent --add-rich-rule='rule family=\"ipv4\" source address=\"192.168.10.0/24\" service name=\"mysql\" accept'", "firewall-cmd --reload"].forEach((c) => runAuto(m, c)); } },
  { id: "L-9", group: "Linux 構築", title: "Web から DB につなぐ（3 層構成）", mid: "web", needs: ["L-7", "L-8"],
    why: "Web サーバー（VLAN 10）から DB サーバー（VLAN 20）へ、ゲートウェイ越しに接続します。SELinux は httpd からの DB 接続も既定で止めています。",
    goals: [
      { t: "tky-web01 に mariadb クライアントを入れた", f: () => !!W() && W().pkgs.includes("mariadb") },
      { t: "tky-web01 から app ユーザーで db01 の shop に接続し、SELECT できた", f: () => !!W() && !!W().track.dbSelectRemote },
      { t: "SELinux の httpd_can_network_connect_db を永続的に on にした", f: () => !!W() && W().bools.httpd_can_network_connect_db && W().boolsRun.httpd_can_network_connect_db },
    ],
    hints: ["つながらないときは、エラー番号で切り分けます。2002 は経路・ファイアウォール、1130 は接続元ホストの許可、1045 はパスワード。", "setsebool は -P を付けないと再起動で元に戻ります。", "コマンドラインの mysql は httpd ではないので SELinux の影響を受けません。PHP などのアプリ（httpd）から接続するときに必要になる設定です。"],
    cmds: ["dnf install -y mariadb", "mysql -h 192.168.20.31 -u app -p shop", "SELECT * FROM items;", "exit", "getsebool httpd_can_network_connect_db", "setsebool -P httpd_can_network_connect_db on"],
    solve() { ["dnf install -y mariadb", `mysql -h 192.168.20.31 -u app -pAppPass#2026 shop -e "SELECT * FROM items;"`, "setsebool -P httpd_can_network_connect_db on"].forEach((c) => runAuto(W(), c)); } },
  { id: "L-10", group: "Linux 構築", title: "再起動して、設定が残っているか確かめる", mid: "web", needs: ["L-1", "L-2", "L-3", "L-4", "L-5", "L-6", "L-7", "L-8", "L-9"],
    why: "「再起動しても同じ状態に戻る」ことが構築の完了条件です。一時的な設定（ip addr add、--permanent なし、-P なし）はここで見つかります。",
    goals: [
      { t: "tky-web01 と db01 を両方再起動した（このミッションを開いた後）", f: () => !!S.track.l10 && !!W() && !!D() && W().boot > S.track.l10.web && D().boot > S.track.l10.db },
      { t: "tky-web01：IP・時刻同期・/data・httpd がそろって起動した", f: () => !!W() && !W().emergency && myAddrs(W()).some((a) => a.ip === "192.168.10.11") && chronySynced(W()) && lvMounted(W(), "/data") && SVCactive(W(), "httpd") },
      { t: "db01：IP と mariadb が起動し、tky-web01 から 3306 に届く", f: () => !!W() && !!D() && SVCactive(D(), "mariadb") && tcpConnect(W(), "192.168.20.31", 3306).ok },
      { t: "再起動後にクライアント PC から Web が見えた", f: () => !!(S.track.client && S.track.client.ok && S.track.l10 && S.track.client.at >= (S.track.l10.bootAt || 0)) },
    ],
    hints: ["ターミナルで reboot（または sudo reboot）。db01 はマシン切り替えで選んでから実行します。", "動いていないサービスは systemctl list-units --failed と journalctl -b -p err で探します。"],
    cmds: ["reboot", "systemctl list-units --failed", "journalctl -b -p err", "chronyc sources", "df -h"],
    client: true,
    open() { if (!S.track.l10 && W() && D()) S.track.l10 = { web: W().boot, db: D().boot }; },
    solve() { this.open(); bootUp(W()); bootUp(D()); S.track.l10.bootAt = Date.now() - 1; clientCheck(); } },
  // ---------------- トラブル対応 ----------------
  { id: "T-1", group: "トラブル対応", title: "Web ページが見えない", mid: "web", needs: ["L-7"],
    why: "「サイトが見えない」と連絡が来ました。原因は 1 つとは限りません。サーバーの中から外へ、順に切り分けます。",
    story: "障害を起こすと、httpd の停止・ファイアウォール・ファイルの SELinux ラベルの 3 か所が壊れます。",
    goals: [
      { t: "httpd が起動していて、自動起動も有効", f: () => svcOn(W(), "httpd") },
      { t: "ファイアウォールで http が開いている（永続・実行中とも）", f: () => fwHas(W(), "http") && fwHas(W(), "http", true) },
      { t: "index.html の SELinux ラベルが httpd_sys_content_t", f: () => !!W() && (W().fs["/var/www/html/index.html"] || {}).ctx === "httpd_sys_content_t" },
      { t: "クライアント PC から表示できた", f: () => !!(S.track.client && S.track.client.ok && S.track.client.at >= (S.track.t1 || 0)) },
    ],
    hints: ["まずサーバー自身で systemctl status httpd → curl -I http://localhost/。", "自分では 200 なのに外から見えないなら、ファイアウォール。", "403 Forbidden で権限は正しいのに読めないなら SELinux。ls -Z で型（_t）を見ます。mv はラベルを引き継ぎ、cp は付け直します。"],
    cmds: ["systemctl status httpd", "systemctl enable --now httpd", "curl -I http://localhost/", "ls -lZ /var/www/html/", "ausearch -m avc", "restorecon -Rv /var/www/html", "firewall-cmd --list-services", "firewall-cmd --permanent --add-service=http", "firewall-cmd --reload"],
    client: true,
    brk() { const m = W(); runAuto(m, "systemctl disable --now httpd"); runAuto(m, "firewall-cmd --permanent --remove-service=http"); runAuto(m, "firewall-cmd --reload"); wfile(m, "/root/index.html", "<h1>tky-web01</h1>\n<p>メンテナンス後の新しいページ</p>\n", { ctx: "admin_home_t" }); runAuto(m, "mv -f /root/index.html /var/www/html/index.html"); S.track.t1 = Date.now(); S.track.client = null; },
    solve() { ["systemctl enable --now httpd", "firewall-cmd --permanent --add-service=http", "firewall-cmd --reload", "restorecon -Rv /var/www/html"].forEach((c) => runAuto(W(), c)); clientCheck(); } },
  { id: "T-2", group: "トラブル対応", title: "/var がいっぱい", mid: "web", needs: ["L-1"],
    why: "監視から「/var 使用率 99%」のアラート。dnf も失敗します。何が容量を使っているか探し、業務アプリは止めずに空きを作ります。",
    story: "障害を起こすと、業務アプリ appd がデバッグログを書き続けて /var を埋めます。",
    goals: [
      { t: "/var の使用率を 80% 未満に戻した", f: () => !!W() && varPct(W()) < 80 },
      { t: "業務アプリ appd は動いたまま", f: () => !!W() && SVCactive(W(), "appd") },
      { t: "★ 再発に備えて /var の LV を広げた（lvextend -r）", f: () => !!W() && !!W().lvm.lvs["rl/var"] && W().lvm.lvs["rl/var"].size > (S.track.t2size || 1e9) + 0.5, opt: true },
    ],
    hints: ["df -h で場所を特定 → du -sh /var/* | sort -h → du -sh /var/log/* で大きいディレクトリをたどります。", "使用中のファイルを rm しても、プロセスが開いている間は容量が戻りません。lsof | grep deleted で確認できます。", "中身だけ空にするなら truncate -s 0 ファイル名。消してしまったら、そのプロセスを再起動します。"],
    cmds: ["df -h", "du -sh /var/* | sort -h", "du -sh /var/log/*", "ls -lh /var/log/app/", "truncate -s 0 /var/log/app/debug.log", "lsof | grep deleted", "systemctl restart appd", "vgs", "lvextend -r -L +10G /dev/rl/var"],
    brk() { const m = W(); m.svc.appd = { enabled: true, active: false }; mkdirp(m, "/var/log/app"); mkdirp(m, "/opt/app/bin"); wfile(m, "/opt/app/bin/appd", "#!/bin/bash\n# sample business application\n", { mode: "755" }); svcStart(m, "appd"); const mo = m.mounts.find((q) => q.mnt === mountOf(m, "/var/log")); const sz = m.fsys[mo.dev].size; const free = sz - mountUsage(m, mo.mnt); wfile(m, "/var/log/app/debug.log", "", { size: Math.max(0.1, free - sz * 0.005) }); m.fs["/var/log/app/debug.log"].held = "appd"; wfile(m, "/var/log/app/app.log", "2026-11-28 08:00:01 INFO started\n2026-11-28 08:00:02 DEBUG log level=DEBUG (本番では INFO にする)\n"); log(m, "appd", "write failed: No space left on device", "err"); S.track.t2size = (m.lvm.lvs["rl/var"] || { size: 0 }).size; },
    solve() { ["truncate -s 0 /var/log/app/debug.log"].forEach((c) => runAuto(W(), c)); } },
  { id: "T-3", group: "トラブル対応", title: "再起動したら起動しない", mid: "web", needs: ["L-6", "L-7"],
    why: "作業後に再起動したら、画面に「You are in emergency mode」。/etc/fstab の誤りで /data がマウントできず、起動が止まっています。",
    story: "障害を起こすと、/etc/fstab に打ち間違いを入れ、httpd の自動起動も外してから再起動します。",
    goals: [
      { t: "/etc/fstab を正しく直した", f: () => !!W() && fstabOk(W()) && parseFstab(W()).some((e) => e.mnt === "/data") },
      { t: "緊急モードを抜けて通常起動した", f: () => !!W() && !W().emergency && SVCactive(W(), "sshd") },
      { t: "/data がマウントされている", f: () => lvMounted(W(), "/data") },
      { t: "httpd を起動し、自動起動も有効に戻した", f: () => svcOn(W(), "httpd") },
    ],
    hints: ["journalctl -xb で、どの行のどのデバイスが見つからないかを確認します。", "lsblk や blkid で本当のデバイス名・UUID を確かめて、vi /etc/fstab で直します（読み込み専用と言われたら mount -o remount,rw /）。", "直したら systemctl daemon-reload → mount -a → systemctl default（または reboot）。", "なくても起動を続けてよいディスクには nofail を付けておく方法もあります。"],
    cmds: ["journalctl -xb", "cat /etc/fstab", "lsblk", "vi /etc/fstab", "systemctl daemon-reload", "mount -a", "systemctl default", "systemctl enable --now httpd"],
    brk() { const m = W(); runAuto(m, "systemctl disable httpd"); const t = (readF(m, "/etc/fstab") || "").split("\n").map((l) => (/\s\/data\s/.test(l) ? "/dev/mapper/datavg-datalvv /data                   xfs     defaults        0 0" : l)).join("\n"); wfile(m, "/etc/fstab", t); bootUp(m); },
    solve() { const m = W(); runAuto(m, "sed -i 's/datalvv/datalv/' /etc/fstab"); runAuto(m, "systemctl daemon-reload"); runAuto(m, "mount -a"); runAuto(m, "systemctl default"); runAuto(m, "systemctl enable --now httpd"); } },
];
const MI = Object.fromEntries(MISSIONS.map((x) => [x.id, x]));
const GROUPS = ["物理サーバー", "仮想サーバー", "Linux 構築", "トラブル対応"];
function goalsState(ms) { return ms.goals.map((g) => { let ok = false; try { ok = !!g.f(); } catch { ok = false; } return { ...g, ok }; }); }
function missionDone(id) { const ms = MI[id]; if (ms.brk && !S.track["brk_" + id]) return false; return goalsState(ms).every((g) => g.ok || g.opt); }
// 前提を自動で整える
function prepare(id, seen = new Set()) {
  for (const n of MI[id].needs || []) {
    if (seen.has(n)) continue; seen.add(n);
    if (!missionDone(n)) { prepare(n, seen); try { MI[n].solve(); } catch (e) { console.warn("solve", n, e); } }
    if (missionDone(n)) S.done[n] = true;
  }
}
