// 仮想サーバー編 ② 内部構造（仮想ディスク・仮想ネットワーク・DB）
const { seriesMap } = require("./common");

module.exports = async (D) => {
  let s;
  D.titleSlide({
    series: "仮想サーバー編 ②",
    title: "仮想サーバーの内部構造",
    subtitle: "仮想ディスク・仮想ネットワーク・DB ── VMの正体、データストア、仮想スイッチ、CPUとメモリの割り当て、VMの中のOSとDBまで",
  });

  s = D.slide("このシリーズの全体像", "物理編②で見たOS・ストレージ・DBの中身に、**仮想化の層**が1段加わるとどうなるかを見ていく");
  await seriesMap(D, s, "v2");

  s = D.slide("VMの「中」と「外」", "VMの中は物理サーバーとほぼ同じ。違いは**VMの外側（ハイパーバイザーの世界）**にある",
    "ゲストOSの中のディレクトリ構造・権限・systemd・LVM・DBの仕組みは、物理編②の内容がそのまま当てはまる。この資料では、VMの外側にある「VMのファイル」「データストア」「仮想スイッチ」「CPUとメモリの割り当て」を中心に見ていく。");
  D.rect(s, 0.6, 1.85, 6.0, 2.4, { fill: "accent1", fillT: 88, round: true });
  D.text(s, "VMの中（ゲストOS）", { x: 0.8, y: 1.95, w: 5.6, h: 0.4, size: 16, bold: true, color: "accent1", margin: 0 });
  ["アプリ・DB", "ディレクトリ・権限・systemd", "パーティション・LVM・XFS"].forEach((t, i) => D.box(s, 0.8, 2.45 + i * 0.58, 5.6, 0.5, t, { fill: "accent1", color: "bg1", bold: true, size: 13 }));
  D.text(s, "▶ 物理編②と同じ", { x: 0.8, y: 4.3, w: 5.6, h: 0.4, size: 14, bold: true, color: "accent1", margin: 0 });
  D.rect(s, 0.6, 4.75, 6.0, 2.1, { fill: "accent2", fillT: 88, round: true });
  D.text(s, "VMの外（ハイパーバイザーの世界）", { x: 0.8, y: 4.85, w: 5.6, h: 0.4, size: 16, bold: true, color: "accent2", margin: 0 });
  ["VMのファイル", "データストア", "仮想スイッチ", "CPU・メモリの配分"].forEach((t, i) => D.box(s, 0.8 + (i % 2) * 2.85, 5.35 + Math.floor(i / 2) * 0.72, 2.75, 0.6, t, { fill: "accent2", color: "bg1", bold: true, size: 13 }));
  const parts = [
    { t: "A. VMの正体", d: "VMはファイルとプロセスでできている。仮想ハードウェアの種類", c: "accent1" },
    { t: "B. 仮想ストレージ", d: "データストア、シン／シック、スナップショット、SAN・NFS・マルチパス", c: "accent2" },
    { t: "C. 仮想ネットワーク", d: "仮想スイッチ、ポートグループ、VLAN、NICチーミング", c: "accent5" },
    { t: "D. リソース管理", d: "CPUのスケジューリング、メモリの回収、予約・制限・シェア", c: "accent4" },
    { t: "E. VMの中のOS・DB・コンテナ", d: "ゲストから見た仮想環境、ディスク拡張、DB設計、バックアップ、コンテナ", c: "accent3" },
  ];
  parts.forEach((p, i) => {
    const y = 1.85 + i * 1.0;
    D.rect(s, 6.9, y, 5.83, 0.9, { fill: "bg2", round: true });
    D.text(s, p.t, { x: 7.1, y: y + 0.06, w: 5.4, h: 0.38, size: 15, bold: true, color: p.c, margin: 0 });
    D.text(s, p.d, { x: 7.1, y: y + 0.44, w: 5.5, h: 0.4, size: 12, margin: 0 });
  });

  // ========== A ==========
  D.section("A", "VMの正体", "VMは「設定ファイル＋仮想ディスクのファイル」と「ホスト上で動くプロセス」でできている");

  s = D.slide("VMは「ファイル」でできている", "VMware ESXi のVMは、データストア上の**1つのフォルダ**にまとまっている。コピーや移動ができるのはこのため",
    "-flat.vmdk が仮想ディスクの中身そのもので、.vmdk はその大きさや形式を書いた小さな記述ファイル。.vswp はVMの電源が入っている間だけ作られるスワップ用ファイルで、メモリ予約をしていない分の大きさになる。スナップショットを取ると -000001.vmdk のような差分ファイルが増える。");
  D.code(s, "[datastore1] web01/\n├── web01.vmx            # 設定（vCPU数・メモリ・デバイス）\n├── web01.vmxf           # 補助的な設定\n├── web01.nvram          # BIOS / UEFI の設定\n├── web01.vmdk           # 仮想ディスクの記述ファイル\n├── web01-flat.vmdk      # 仮想ディスクの中身（実データ）\n├── web01-000001.vmdk    # スナップショットの差分\n├── web01.vmsd           # スナップショットの一覧\n├── web01-xxxx.vswp      # 電源ON中だけのスワップ\n└── vmware.log           # VMのログ（調査に使う）\n\n# ESXi のシェルでは実体のパス\n/vmfs/volumes/datastore1/web01/", { x: 0.6, y: 1.85, w: 7.0, h: 5.0, size: 13, title: "VMのフォルダ（VMware ESXi）" });
  await D.cards(s, [
    { title: ".vmx（設定）", body: "テキストファイル。`numvcpus = \"2\"`、`memSize = \"4096\"` のように仮想ハードウェアの構成が書かれている", color: "accent1" },
    { title: ".vmdk（ディスク）", body: "ゲストOSから見ると1台のディスク。中にパーティションやLVMがある", color: "accent2" },
    { title: "vmware.log", body: "起動しない・落ちたときの調査に使う。電源操作のたびに世代が変わる", color: "accent5" },
  ], { x: 7.9, y: 1.85, w: 4.83, h: 5.0, cols: 1, size: 13, titleSize: 15, gapY: 0.15 });

  s = D.slide("ハイパーバイザー別のファイル構成", "名前は違っても、**設定ファイル＋ディスクファイル＋差分ファイル**という構造は共通している");
  D.table(s, [
    ["", "VMware ESXi", "Hyper-V", "KVM（libvirt）", "Proxmox VE"],
    ["設定", ".vmx", ".vmcx（バイナリ）", "/etc/libvirt/qemu/<VM名>.xml", "/etc/pve/qemu-server/<ID>.conf"],
    ["ディスク", ".vmdk ＋ -flat.vmdk", ".vhdx", ".qcow2 または raw", "LVM-thin の LV、または .qcow2"],
    ["ディスクの置き場所", "データストア（VMFS・NFS・vSAN）", "指定した保存先（CSV・SMB共有）", "/var/lib/libvirt/images/", "ストレージ（local-lvm など）"],
    ["スナップショット", "-00000N.vmdk", ".avhdx（チェックポイント）", "qcow2 の内部 or 外部", "qcow2・LVM-thin・ZFS など"],
    ["実行時の状態", ".vswp", ".vmrs", "（qemu プロセスのメモリ）", "（qemu プロセスのメモリ）"],
    ["ログ", "vmware.log", "イベントログ（Hyper-V-VMMS 等）", "/var/log/libvirt/qemu/<VM名>.log", "タスクログ・journalctl"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [1.9, 2.4, 2.6, 2.7, 2.53], size: 13, rowH: 0.62, boldFirst: true });
  await D.callout(s, "Hyper-Vのスナップショットは**チェックポイント**と呼ぶ。設定ファイルの既定の保存先は `C:\\ProgramData\\Microsoft\\Windows\\Hyper-V`", { x: 0.6, y: 6.25, w: 12.13, h: 0.6, kind: "info", size: 13 });

  s = D.slide("VMは「プロセス」として動く", "動いているVMは、ホストから見ると**1つのプロセス**。vCPUはその中のスレッドとして動く",
    "KVMではVM1台がqemu-kvmという1つのLinuxプロセスになり、vCPUの数だけスレッドを持つ。ホストのLinuxスケジューラがそのスレッドを物理CPUに割り当てる。ホストが忙しいと、vCPUは「動きたいのに順番待ち」の状態になり、ゲストOSの top では st（steal：盗まれた時間）として見える。");
  D.rect(s, 0.6, 1.85, 6.3, 3.0, { fill: "bg2", round: true });
  D.text(s, "ホスト（KVM）", { x: 0.8, y: 1.95, w: 5, h: 0.35, size: 14, bold: true, margin: 0 });
  [["qemu-kvm（web01）", ["vCPU0", "vCPU1"], "accent1"], ["qemu-kvm（db01）", ["vCPU0", "vCPU1", "vCPU2", "vCPU3"], "accent2"]].forEach(([n, th, c], i) => {
    const y = 2.4 + i * 1.05;
    D.box(s, 0.8, y, 2.4, 0.85, n, { fill: c, color: "bg1", bold: true, size: 12 });
    th.forEach((t, k) => D.chip(s, 3.35 + k * 0.85, y + 0.17, 0.78, 0.5, t, c, { size: 10 }));
  });
  D.box(s, 0.8, 4.35, 5.9, 0.4, "Linuxのスケジューラが物理CPUへ割り当てる", { fill: "accent6", color: "text1", bold: true, size: 12 });
  D.code(s, "# KVMホストで\nps -ef | grep qemu-kvm\nvirsh list --all\nvirsh vcpuinfo web01\n\n# ESXiで\nesxcli vm process list\nesxtop            # c キーでCPU、%RDY に注目", { x: 7.2, y: 1.85, w: 5.53, h: 3.0, size: 13, title: "ホスト側から見る" });
  D.code(s, "$ top\n%Cpu(s): 12.0 us, 3.0 sy, 0.0 ni, 70.0 id, 0.0 wa, 0.0 hi, 0.0 si, 15.0 st\n                                                                 ↑ steal", { x: 0.6, y: 5.0, w: 7.6, h: 1.85, size: 12, title: "ゲストOSの中から見る" });
  await D.callout(s, "**st（steal）が常に数%以上**ならホストのCPUが取り合いになっている。VMの中をいくら調べても原因は見つからない", { x: 8.45, y: 5.0, w: 4.28, h: 1.85, kind: "warn", size: 13 });

  s = D.slide("仮想ハードウェア：ゲストから見える機器", "VMに付ける機器は**エミュレーション（互換性重視）**か**準仮想化（速さ重視）**かを選べる。本番は準仮想化が基本",
    "エミュレーションの機器（E1000E や LSI Logic SAS）は実在する機器を真似ているため、どのOSでも標準ドライバで動くが、処理が重い。準仮想化の機器（VMXNET3、PVSCSI、virtio）は仮想環境専用で速いが、ゲストにドライバが必要。最近のLinuxは標準でドライバを持っている。Windowsは VMware Tools や virtio ドライバを入れる。");
  D.table(s, [
    ["機器", "VMware ESXi", "KVM", "Hyper-V", "ゲストでの名前（例）"],
    ["ディスクコントローラ", "PVSCSI（準）/ LSI Logic SAS / NVMe", "virtio-scsi / virtio-blk（準）", "SCSIコントローラ（第2世代）", "/dev/sda、/dev/vda、/dev/nvme0n1"],
    ["NIC", "VMXNET3（準）/ E1000E", "virtio-net（準）/ e1000", "ネットワークアダプター", "ens192、enp1s0、eth0"],
    ["ファームウェア", "BIOS / EFI、セキュアブート", "SeaBIOS / OVMF（UEFI）", "第1世代＝BIOS / 第2世代＝UEFI", ""],
    ["TPM", "vTPM", "swtpm", "仮想TPM", "Windows 11 などで必要"],
    ["ゲストツール", "VMware Tools / open-vm-tools", "qemu-guest-agent", "統合サービス（標準搭載）", "シャットダウン・IP表示・静止化"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.0, 2.9, 2.6, 2.45, 2.18], size: 13, rowH: 0.66, boldFirst: true });
  await D.callout(s, "**ゲストツールは必ず入れる**：ないとホストから正常にシャットダウンできず、IPアドレスも見えず、バックアップ時の静止化（ファイルの整合）もできない", { x: 0.6, y: 6.0, w: 12.13, h: 0.85, kind: "point", size: 13 });

  // ========== B ==========
  D.section("B", "仮想ストレージ", "ゲストOSのディスクは、ホスト側では「データストア上のファイル」。その下にもう一度、物理のストレージがある");

  s = D.slide("仮想環境のストレージ階層", "物理編②の6段の上に、**データストアと仮想ディスク**が挟まる。どこで容量が減るかを追えるようにする",
    "ゲストOSの中で「ディスクがいっぱい」と言っても、ゲストのファイルシステムが満杯なのか、データストアが満杯なのかで対処が違う。データストアが満杯になると、その上のシンプロビジョニングのVMは書き込めなくなり停止（一時停止）することがある。");
  const L = [
    ["① 物理ディスク", "ストレージ装置やホスト内蔵のSSD", "accent3", "ホスト・ストレージ"],
    ["② RAID / ディスクプール", "ストレージ装置が束ねる", "text2", "ホスト・ストレージ"],
    ["③ LUN / NFS共有", "ホストに渡す単位", "accent5", "ホスト・ストレージ"],
    ["④ データストア", "VMFS / NFS / vSAN", "accent4", "ハイパーバイザー"],
    ["⑤ 仮想ディスク", "web01.vmdk（ファイル）", "accent2", "ハイパーバイザー"],
    ["⑥ ゲストのディスク", "/dev/sda", "accent1", "ゲストOS"],
    ["⑦ パーティション・LVM・XFS", "/、/var、/data", "accent1", "ゲストOS"],
  ];
  L.forEach(([t, d, c, who], i) => {
    const y = 6.3 - i * 0.7;
    const w = 7.6 - i * 0.3, x = 0.6 + i * 0.15;
    D.box(s, x, y, w, 0.6, `**${t}**　${d}`, { fill: c, color: "bg1", size: 13, radius: 0.04 });
  });
  D.rect(s, 8.5, 1.9, 4.23, 1.95, { fill: "accent1", fillT: 88, round: true });
  D.text(s, "ゲストOSの担当", { x: 8.7, y: 1.98, w: 3.8, h: 0.35, size: 14, bold: true, color: "accent1", margin: 0 });
  D.text(s, "⑥⑦ 物理編②と同じ。lsblk・df -h・LVMで管理", { x: 8.7, y: 2.4, w: 3.9, h: 1.3, size: 13, margin: 0 });
  D.rect(s, 8.5, 4.0, 4.23, 1.35, { fill: "accent4", fillT: 88, round: true });
  D.text(s, "ハイパーバイザーの担当", { x: 8.7, y: 4.08, w: 3.8, h: 0.35, size: 14, bold: true, color: "accent4", margin: 0 });
  D.text(s, "④⑤ データストアの空き・仮想ディスクの形式", { x: 8.7, y: 4.5, w: 3.9, h: 0.8, size: 13, margin: 0 });
  D.rect(s, 8.5, 5.5, 4.23, 1.35, { fill: "accent3", fillT: 85, round: true });
  D.text(s, "ストレージ装置の担当", { x: 8.7, y: 5.58, w: 3.8, h: 0.35, size: 14, bold: true, color: "accent3", margin: 0 });
  D.text(s, "①〜③ RAID・LUN・経路・性能", { x: 8.7, y: 6.0, w: 3.9, h: 0.8, size: 13, margin: 0 });

  s = D.slide("データストアの種類", "VMのファイルを置く場所が**データストア**。ブロック型かファイル型か、共有できるかで選ぶ");
  D.table(s, [
    ["種類", "形式", "つなぎ方", "特徴"],
    ["VMFS", "ブロック（VMware専用FS）", "ローカル・FC・iSCSI", "複数ホストで同時に使えるクラスタ用FS"],
    ["NFS", "ファイル（NASの共有）", "IP（NFS v3 / v4.1）", "設定が簡単。容量管理はNAS側"],
    ["vSAN", "内蔵ディスクを束ねる（HCI）", "ホスト間のネットワーク", "ストレージ装置が不要。複数ホストに複製"],
    ["CSV（Hyper-V）", "クラスタ共有ボリューム", "FC・iSCSI・S2D", "クラスタの全ノードから同時に使える"],
    ["SMB 3（Hyper-V）", "ファイル共有", "IPネットワーク", "ファイルサーバーにVMを置く"],
    ["KVM（プール）", "ディレクトリ・LVM・Ceph RBD", "ローカル・NFS・iSCSI", "virsh pool-list で確認"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.3, 3.5, 2.9, 3.43], size: 13, rowH: 0.56, boldFirst: true });
  await D.callout(s, "**vMotion・HAには共有ストレージが前提**（vSANやストレージvMotionで代替もできる）。ローカルディスクだけのホストではVMはそのホストに縛られる", { x: 0.6, y: 6.1, w: 12.13, h: 0.75, kind: "point", size: 13 });

  s = D.slide("シン と シック（プロビジョニング）", "仮想ディスクの容量を**最初に確保するか、使った分だけ確保するか**。容量効率と性能・安全性のトレードオフ",
    "シンプロビジョニングでは、合計の割り当て容量がデータストアの容量を超えても作れてしまう（オーバーコミット）。ゲストが実際に書き込み続けるとデータストアがあふれ、その上のVMがすべて書き込めなくなる。データストアの使用率は必ず監視し、しきい値（例：80%）で通知する。");
  const types = [
    { t: "シック（Lazy Zeroed）", d: "容量は最初に確保。ゼロ埋めは初回書き込み時", c: "accent5", fillW: 1.0, used: 0.3 },
    { t: "シック（Eager Zeroed）", d: "容量を確保し、最初に全部ゼロ埋め。作成は遅いが書き込みが安定", c: "accent2", fillW: 1.0, used: 0.3 },
    { t: "シン", d: "書いた分だけ確保。容量効率がよいが、あふれる危険がある", c: "accent1", fillW: 0.3, used: 0.3 },
  ];
  D.text(s, "例：100GBの仮想ディスクに、ゲストが30GB書き込んだとき（データストアの消費量）", { x: 0.6, y: 1.85, w: 12, h: 0.35, size: 14, bold: true, margin: 0 });
  types.forEach((ty, i) => {
    const y = 2.3 + i * 0.88;
    D.text(s, ty.t, { x: 0.6, y, w: 3.0, h: 0.4, size: 15, bold: true, color: ty.c, margin: 0 });
    D.text(s, ty.d, { x: 0.6, y: y + 0.38, w: 3.5, h: 0.48, size: 11, margin: 0 });
    D.rect(s, 4.2, y + 0.1, 6.0, 0.65, { fill: "bg2", line: "accent3", lineW: 0.75 });
    D.rect(s, 4.2, y + 0.1, 6.0 * ty.fillW, 0.65, { fill: ty.c, fillT: 55 });
    D.rect(s, 4.2, y + 0.1, 6.0 * ty.used, 0.65, { fill: ty.c });
    D.text(s, ty.fillW === 1 ? "消費 100GB" : "消費 30GB", { x: 10.35, y: y + 0.1, w: 2.3, h: 0.65, size: 15, bold: true, valign: "middle", margin: 0 });
  });
  D.table(s, [
    ["", "シック", "シン"],
    ["容量効率", "悪い（使わなくても確保）", "よい"],
    ["性能", "安定（特にEager）", "書き込み時に領域確保の処理が入る"],
    ["リスク", "少ない", "データストアがあふれるとVMが止まる"],
    ["他製品では", "Hyper-V：容量固定 ／ KVM：raw・preallocation", "Hyper-V：容量可変 ／ KVM：qcow2（既定）"],
  ], { x: 0.6, y: 4.95, w: 12.13, colW: [1.6, 5.0, 5.53], size: 12, rowH: 0.36, boldFirst: true });

  s = D.slide("スナップショットの内部", "スナップショットは「コピー」ではなく**差分の積み重ね**。だから一瞬で取れ、そして放置すると重くなる",
    "スナップショットを削除すると、差分ファイルの内容を元のディスクに書き戻す「統合（コンソリデーション）」が行われ、大きな差分ほど時間がかかりI/Oが重くなる。元に戻す（リバート）と、差分を捨てて取得時点に戻る。どちらも元のディスクに依存しているので、元のディスクが壊れればスナップショットも使えない。");
  D.box(s, 0.6, 2.2, 2.6, 1.3, "web01.vmdk\n（元のディスク）\n読み取り専用になる", { fill: "accent3", color: "bg1", bold: true, size: 12 });
  D.line(s, 3.25, 2.85, 3.85, 2.85, { width: 2 });
  D.box(s, 3.9, 2.2, 2.6, 1.3, "-000001.vmdk\n（スナップショット1\n以降の書き込み）", { fill: "accent1", color: "bg1", bold: true, size: 12 });
  D.line(s, 6.55, 2.85, 7.15, 2.85, { width: 2 });
  D.box(s, 7.2, 2.2, 2.6, 1.3, "-000002.vmdk\n（スナップショット2\n以降の書き込み）", { fill: "accent1", color: "bg1", bold: true, size: 12 });
  D.box(s, 10.1, 2.2, 2.63, 1.3, "VMが今\n読み書きしているのは\nいちばん右", { fill: "bg2", line: "accent1", bold: true, size: 12 });
  D.text(s, "読み込みは右から順に探し、無ければ左へ（チェーンが長いほど遅い）", { x: 0.6, y: 3.6, w: 12.13, h: 0.35, size: 13, bold: true, color: "accent1", margin: 0 });
  await D.cards(s, [
    { icon: "FaRotateLeft", title: "元に戻す（リバート）", body: "差分を捨てて、取得した時点に戻る。作業の失敗を一瞬で取り消せる", color: "accent2" },
    { icon: "FaCodeMerge", title: "削除（統合）", body: "差分を元のディスクに書き戻す。大きな差分ほど時間とI/Oがかかる", color: "accent5" },
    { icon: "FaTriangleExclamation", title: "バックアップではない", body: "同じデータストアにあり、元のディスクに依存する。元が壊れれば全部使えない", color: "accent4" },
  ], { x: 0.6, y: 4.15, w: 12.13, h: 2.7, cols: 3, size: 13, titleSize: 15 });

  s = D.slide("共有ストレージとマルチパス", "共有ストレージへの道は**必ず2本以上**。1本切れてもI/Oを止めないのがマルチパス",
    "FC（ファイバーチャネル）ではHBAごとにWWPNという識別子があり、FCスイッチのゾーニングとストレージ装置のLUNマスキングで「どのホストがどのLUNを見られるか」を制御する。iSCSIではIQNという名前で同じことを行う。iSCSIは業務の通信と分けた専用のVLAN・NICを用意し、必要に応じてジャンボフレーム（MTU 9000）を使う。");
  D.box(s, 0.6, 1.95, 2.4, 1.0, "ESXiホスト", { fill: "accent1", color: "bg1", bold: true, size: 14 });
  D.chip(s, 0.6, 3.1, 1.15, 0.5, "HBA1", "accent5", { size: 12 }); D.chip(s, 1.85, 3.1, 1.15, 0.5, "HBA2", "accent5", { size: 12 });
  D.box(s, 0.3 + 0.3, 4.2, 1.15, 0.7, "FC SW-A", { fill: "accent2", color: "bg1", bold: true, size: 12 });
  D.box(s, 1.85, 4.2, 1.15, 0.7, "FC SW-B", { fill: "accent2", color: "bg1", bold: true, size: 12 });
  D.line(s, 1.17, 3.6, 1.17, 4.2, { color: "accent5", width: 2 }); D.line(s, 2.42, 3.6, 2.42, 4.2, { color: "accent5", width: 2 });
  D.box(s, 0.6, 5.4, 2.4, 1.0, "ストレージ装置\nコントローラA / B", { fill: "text2", color: "bg1", bold: true, size: 12 });
  D.line(s, 1.17, 4.9, 1.17, 5.4, { color: "accent2", width: 2 }); D.line(s, 2.42, 4.9, 2.42, 5.4, { color: "accent2", width: 2 });
  D.line(s, 1.17, 4.9, 2.42, 5.4, { color: "accent2", width: 1, dash: "dash" }); D.line(s, 2.42, 4.9, 1.17, 5.4, { color: "accent2", width: 1, dash: "dash" });
  D.table(s, [
    ["", "FC SAN", "iSCSI", "NFS"],
    ["運ぶもの", "ブロック", "ブロック", "ファイル"],
    ["ネットワーク", "専用のFC（16/32Gbps）", "IP（10/25GbE）", "IP（10/25GbE）"],
    ["ホスト側の部品", "HBA", "NIC（ソフトウェアイニシエーター）", "NIC"],
    ["識別子", "WWPN", "IQN", "IPアドレス・エクスポート名"],
    ["アクセス制御", "ゾーニング＋LUNマスキング", "CHAP・LUNマスキング", "エクスポートの許可設定"],
    ["向き", "大規模・高性能", "中規模・コスト重視", "手軽・運用がシンプル"],
  ], { x: 3.4, y: 1.85, w: 9.33, colW: [1.8, 2.4, 2.9, 2.23], size: 13, rowH: 0.5, boldFirst: true });
  await D.callout(s, "**パスの選び方（PSP）**：ラウンドロビン（交互に使う）、MRU（最後に使った経路）、固定。ストレージ装置メーカーの推奨に合わせる", { x: 3.4, y: 5.55, w: 9.33, h: 0.9, kind: "info", size: 13 });

  // ========== C ==========
  D.section("C", "仮想ネットワーク", "ホストの中にL2スイッチがある、と考えると分かりやすい。Catalystの知識がそのまま活きる");

  s = D.slide("仮想スイッチの基本", "VMの仮想NIC → **ポートグループ** → 仮想スイッチ → **アップリンク（物理NIC）** → 物理スイッチ",
    "ポートグループはVLAN IDなどの設定を共有する「ポートの集まり」で、VMはどのポートグループにつなぐかで所属ネットワークが決まる。VMkernelポートはホスト自身が使う通信口で、管理（vmk0）、vMotion、iSCSI・NFSなど用途ごとに作る。");
  D.rect(s, 0.6, 1.85, 8.4, 4.0, { fill: "bg2", round: true });
  D.text(s, "ESXiホスト", { x: 0.8, y: 1.92, w: 3, h: 0.35, size: 13, bold: true, margin: 0 });
  [["web01", "accent1"], ["web02", "accent1"], ["db01", "accent2"]].forEach(([n, c], i) => D.box(s, 0.85 + i * 1.7, 2.35, 1.55, 0.6, n, { fill: c, color: "bg1", bold: true, size: 13 }));
  D.box(s, 5.95, 2.35, 1.4, 0.6, "vmk0\n管理", { fill: "accent5", color: "bg1", bold: true, size: 11 });
  D.box(s, 7.45, 2.35, 1.4, 0.6, "vmk1\nvMotion", { fill: "accent5", color: "bg1", bold: true, size: 11 });
  D.rect(s, 0.85, 3.35, 8.0, 1.55, { fill: "accent6", fillT: 50, round: true });
  D.text(s, "↑ 仮想スイッチ\n（vSwitch0）", { x: 7.2, y: 5.0, w: 1.75, h: 0.65, size: 11, bold: true, margin: 0 });
  [["PG：VM-VLAN10", "VLAN 10"], ["PG：VM-VLAN20", "VLAN 20"], ["PG：Management", "VLAN 99"], ["PG：vMotion", "VLAN 98"]].forEach(([t, v], i) => D.box(s, 1.0 + i * 1.95, 3.75, 1.8, 0.95, `**${t.split("：")[1]}**\n${v}`, { fill: "bg1", line: "accent3", size: 11 }));
  [[0, 0], [1, 0], [2, 1], [3, 2], [4, 3]].forEach(([vmI, pgI]) => {
    const fromX = vmI < 3 ? 1.62 + vmI * 1.7 : (vmI === 3 ? 6.65 : 8.15);
    const toX = 1.9 + pgI * 1.95;
    D.line(s, fromX, 2.95, toX, 3.75, { color: "accent3", width: 1, arrow: false });
  });
  D.chip(s, 2.5, 5.15, 1.5, 0.5, "vmnic0", "text2", { size: 12 }); D.chip(s, 5.5, 5.15, 1.5, 0.5, "vmnic1", "text2", { size: 12 });
  D.line(s, 3.25, 4.9, 3.25, 5.15, { width: 1.5, arrow: false }); D.line(s, 6.25, 4.9, 6.25, 5.15, { width: 1.5, arrow: false });
  D.box(s, 1.9, 6.1, 2.7, 0.7, "物理SW1（トランク）", { fill: "accent2", color: "bg1", bold: true, size: 12 });
  D.box(s, 4.9, 6.1, 2.7, 0.7, "物理SW2（トランク）", { fill: "accent2", color: "bg1", bold: true, size: 12 });
  D.line(s, 3.25, 5.65, 3.25, 6.1, { color: "accent2", width: 2 }); D.line(s, 6.25, 5.65, 6.25, 6.1, { color: "accent2", width: 2 });
  D.table(s, [
    ["用語", "意味"],
    ["仮想スイッチ", "ホストの中のL2スイッチ"],
    ["ポートグループ", "VLAN IDなどを共有するポートの集まり。VMはここにつなぐ"],
    ["アップリンク", "仮想スイッチと物理スイッチをつなぐ物理NIC（vmnic）"],
    ["VMkernelポート", "ホスト自身の通信口（管理・vMotion・ストレージ）"],
  ], { x: 9.3, y: 1.85, w: 3.43, colW: [1.25, 2.18], size: 12, rowH: 0.8, boldFirst: true });

  s = D.slide("VLANの扱い（VST・EST・VGT）", "VLANタグを**誰が付けるか**で3つの方式がある。一般的なのはVST（仮想スイッチがタグを付ける）",
    "VSTでは物理スイッチのポートをトランクにし、VMが使うVLANを許可する。ESTでは物理スイッチ側をアクセスポートにして、1本のアップリンクに1つのVLANしか流さない。VGTはゲストOS自身がタグを付ける方式で、vSphereの標準スイッチではポートグループのVLAN IDを4095にする。");
  D.table(s, [
    ["方式", "タグを付けるのは", "ポートグループのVLAN ID", "物理スイッチのポート"],
    ["VST（Virtual Switch Tagging）", "仮想スイッチ", "1〜4094", "トランク（使うVLANを許可）"],
    ["EST（External Switch Tagging）", "物理スイッチ", "0（なし）", "アクセスポート"],
    ["VGT（Virtual Guest Tagging）", "ゲストOS", "4095（標準スイッチ）", "トランク"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.5, 2.4, 3.0, 3.23], size: 14, rowH: 0.55, boldFirst: true });
  D.code(s, "interface GigabitEthernet1/0/11\n description esx01-vmnic0\n switchport mode trunk\n switchport trunk allowed vlan 10,20,98,99\n spanning-tree portfast edge trunk   ! 旧IOSは portfast trunk\n!\ninterface GigabitEthernet1/0/12\n description esx01-vmnic1\n switchport mode trunk\n switchport trunk allowed vlan 10,20,98,99\n spanning-tree portfast edge trunk", { x: 0.6, y: 4.2, w: 6.8, h: 2.65, size: 12, title: "物理スイッチ（Cisco Catalyst）側の設定例" });
  await D.cards(s, [
    { title: "allowed vlan を絞る", body: "VMが使うVLANだけを流す。全部許可にすると不要なブロードキャストも届く", color: "accent1" },
    { title: "ESXiはSTPを話さない", body: "ホストの先はループしない前提。ポートは portfast（edge）にして、すぐ通信できるようにする", color: "accent2" },
  ], { x: 7.7, y: 4.2, w: 5.03, h: 2.65, cols: 1, size: 13, titleSize: 15, gapY: 0.15 });

  s = D.slide("NICチーミングとロードバランシング", "アップリンクを2本以上にして**冗長化と分散**。物理スイッチ側の設定と**必ず組で考える**",
    "既定の「発信元の仮想ポートIDに基づくルート」は、VMごとに使う物理NICを固定的に割り振る方式で、物理スイッチ側にEtherChannelなどの設定が要らない。IPハッシュを使う場合は物理スイッチ側を静的EtherChannel（mode on）にする必要がある。設定が食い違うと通信が不安定になる。");
  D.table(s, [
    ["方式（vSphere）", "仕組み", "物理スイッチ側", "使いどころ"],
    ["発信元の仮想ポートID（既定）", "VMごとに使うNICを割り振る", "設定不要（各ポートはトランク）", "ほとんどの環境の標準"],
    ["送信元MACハッシュ", "MACアドレスでNICを選ぶ", "設定不要", "あまり使われない"],
    ["IPハッシュ", "送信元・宛先IPでNICを選ぶ", "静的EtherChannel（mode on）が必須", "1つのVMで複数NICを使いたいとき"],
    ["物理NIC負荷に基づくルート", "負荷を見て振り直す", "設定不要", "分散スイッチ（vDS）のみ"],
    ["LACP", "スイッチと交渉して束ねる", "LACP（mode active）", "分散スイッチ（vDS）のみ"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.9, 2.8, 3.1, 2.33], size: 13, rowH: 0.52, boldFirst: true });
  D.table(s, [
    ["他の環境では", "設定"],
    ["Hyper-V", "スイッチ埋め込みチーミング（SET）：New-VMSwitch -EnableEmbeddedTeaming $true"],
    ["Linux（KVM）", "bonding（active-backup / 802.3ad）の上にブリッジ br0 を作る"],
  ], { x: 0.6, y: 5.55, w: 12.13, colW: [2.2, 9.93], size: 13, rowH: 0.4, boldFirst: true });

  s = D.slide("仮想スイッチの種類と製品ごとの違い", "考え方は同じ「L2スイッチ」。**どこで設定し、何が使えるか**が製品で違う");
  D.table(s, [
    ["製品", "仮想スイッチ", "特徴"],
    ["VMware", "標準スイッチ（vSS）", "ホストごとに設定。台数が増えると設定のずれが起きやすい"],
    ["", "分散スイッチ（vDS）", "vCenterで一元設定し全ホストに配る。LACP・NetFlowなど"],
    ["Hyper-V", "外部 / 内部 / プライベート", "外部＝物理NIC、内部＝ホストとVM、プライベート＝VM同士"],
    ["KVM", "Linuxブリッジ（br0）/ OVS", "ブリッジは nmcli で作る。OVSは高機能"],
    ["", "libvirt の NAT（virbr0）", "既定の 192.168.122.0/24。外から直接は届かない"],
    ["デスクトップ型", "NAT / ブリッジ / ホストオンリー", "NAT＝PC経由、ブリッジ＝LANに参加、ホストオンリー＝PCとVM"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [1.8, 3.9, 6.43], size: 13, rowH: 0.52, boldFirst: true });
  await D.callout(s, "学習環境でVM同士・PCからVMへ通信させたいなら、まず **ブリッジ** か **ホストオンリー** を選ぶ。NATのままだと外から届かない", { x: 0.6, y: 6.15, w: 12.13, h: 0.7, kind: "tip", size: 13 });

  // ========== D ==========
  D.section("D", "リソース管理", "ハイパーバイザーは限られた物理資源を、VMたちに「順番に」「融通して」配っている");

  s = D.slide("CPUのしくみ", "vCPUは物理CPUを**時間で分け合う**。数が多すぎると、動きたいのに待たされる時間（CPU Ready）が増える",
    "vSphereではesxtopの%RDY（CPU Ready）が、vCPUが実行可能なのに物理CPUを待っていた時間の割合を表す。vCPUあたり5%を超えると注意、10%を超えると性能問題が出やすいという目安がよく使われる。多くのvCPUを持つVMは、すべてのvCPUを同時に動かせる空きを待つ必要があり、かえって遅くなることがある。");
  D.text(s, "物理CPU（4コア）の時間の使われ方", { x: 0.6, y: 1.85, w: 7, h: 0.35, size: 15, bold: true, margin: 0 });
  const sched = [["A", "B", "A", "C", "B", "A"], ["B", "C", "A", "B", "C", "–"], ["C", "A", "B", "–", "A", "B"], ["A", "B", "C", "A", "–", "C"]];
  const col = { A: "accent1", B: "accent2", C: "accent5", "–": "bg2" };
  sched.forEach((row, r) => {
    D.text(s, `コア${r}`, { x: 0.6, y: 2.3 + r * 0.55, w: 0.8, h: 0.45, size: 12, bold: true, valign: "middle", margin: 0 });
    row.forEach((v, c) => D.box(s, 1.45 + c * 0.95, 2.3 + r * 0.55, 0.88, 0.45, v === "–" ? "空き" : "VM" + v, { fill: col[v], color: v === "–" ? "accent3" : "bg1", bold: true, size: 11, radius: 0.02, margin: 0 }));
  });
  D.text(s, "時間 →", { x: 6.1, y: 4.5, w: 1, h: 0.3, size: 12, bold: true, color: "accent3", margin: 0 });
  await D.cards(s, [
    { title: "CPU Ready（vSphere）", body: "待たされた時間。vCPUあたり**5%超で注意**", color: "accent4" },
    { title: "steal（Linuxゲスト）", body: "top の st。ホストに待たされた時間", color: "accent5" },
    { title: "vCPUは少なめから", body: "増やしすぎると待ちが増える", color: "accent1" },
  ], { x: 7.4, y: 1.85, w: 5.33, h: 3.0, cols: 1, size: 12, titleSize: 14, gapY: 0.12 });
  await D.cards(s, [
    { icon: "FaMicrochip", title: "NUMAを意識する", body: "1台のVMのvCPUとメモリを1つのCPUソケット（NUMAノード）の中に収めると速い。大きなVMは vNUMA で配置される", color: "accent2" },
    { icon: "FaGaugeHigh", title: "ホストの使用率", body: "ホスト全体のCPU使用率が高いままだと全VMが遅くなる。HAで1台減っても回るよう余裕を残す", color: "accent1" },
  ], { x: 0.6, y: 5.05, w: 12.13, h: 1.8, cols: 2, size: 13, titleSize: 15, layout: "row", iconSize: 0.42 });

  s = D.slide("メモリのしくみ", "メモリが足りなくなると、ハイパーバイザーは**痛みの小さい順に**VMからメモリを回収する",
    "TPSは同じ内容のメモリページを1つにまとめる仕組みで、セキュリティ上の理由から2014年以降はVM間での共有が既定で無効になっている。バルーニングはゲスト内のドライバ（VMware Tools）がメモリを確保してホストへ返す仕組みで、ゲストOSが自分で不要なメモリを判断できる分だけまだ穏やか。ハイパーバイザースワップ（.vswp）までくると大幅に遅くなる。");
  const steps = [["TPS（ページ共有）", "同じ内容のページをまとめる", "accent2", "ほぼ影響なし"], ["バルーニング", "ゲスト内ドライバがメモリを返す", "accent5", "ゲスト内でスワップが起きることも"], ["圧縮", "メモリの中身を圧縮して詰める", "accent6", "少し遅くなる"], ["ハイパーバイザースワップ", ".vswp（ディスク）へ追い出す", "accent4", "大幅に遅い"]];
  steps.forEach(([t, d, c, imp], i) => {
    const x = 0.6 + i * 3.08, y = 1.9 + i * 0.2;
    D.rect(s, x, y, 2.85, 2.95 - i * 0.2, { fill: c, fillT: c === "accent6" ? 30 : 0, round: true });
    D.text(s, String(i + 1), { x: x + 0.15, y: y + 0.1, w: 0.6, h: 0.5, size: 24, bold: true, color: c === "accent6" ? "text1" : "bg1", margin: 0 });
    D.text(s, t, { x: x + 0.15, y: y + 0.65, w: 2.6, h: 0.45, size: 15, bold: true, color: c === "accent6" ? "text1" : "bg1", margin: 0 });
    D.text(s, d, { x: x + 0.15, y: y + 1.1, w: 2.6, h: 0.65, size: 12, color: c === "accent6" ? "text1" : "bg1", margin: 0 });
    D.text(s, "影響：" + imp, { x: x + 0.15, y: y + 1.75, w: 2.6, h: 0.5, size: 12, bold: true, color: c === "accent6" ? "text1" : "bg1", margin: 0 });
  });
  D.text(s, "軽い　─────────────────────────────▶　重い", { x: 0.6, y: 5.0, w: 12.13, h: 0.35, size: 13, bold: true, color: "accent3", align: "center", margin: 0 });
  D.table(s, [
    ["製品", "メモリを融通する仕組み"],
    ["Hyper-V", "動的メモリ（スタートアップ・最小・最大を指定して自動で増減）"],
    ["KVM", "virtio-balloon、KSM（同じページの統合）"],
  ], { x: 0.6, y: 5.45, w: 7.4, colW: [1.6, 5.8], size: 12, rowH: 0.4, boldFirst: true });
  await D.callout(s, "**本番の重要なVM（特にDB）はメモリをオーバーコミットしない**。予約（リザベーション）で確保しておく", { x: 8.3, y: 5.45, w: 4.43, h: 1.4, kind: "warn", size: 13 });

  s = D.slide("予約・制限・シェア", "資源の取り合いが起きたときの**ルール**を決めておく。普段は効かず、足りなくなったときに効く",
    "シェアは比率なので、取り合いが起きていないときは何もしない。予約は常に確保されるので、予約を増やすとそのホストに載せられるVMが減り、HAの空きにも影響する。資源プール（リソースプール）を使うと、部署やシステム単位でまとめて予約・制限・シェアを設定できる。");
  await D.cards(s, [
    { icon: "FaLock", title: "予約（Reservation）", body: ["**最低限これだけは必ず確保**", "例：DBのメモリ16GBを予約 → バルーニング・スワップの対象外", "△ 予約が多いと載せられるVM数が減る"], color: "accent1" },
    { icon: "FaBan", title: "制限（Limit）", body: ["**これ以上は使わせない**上限", "例：検証VMはCPU 2GHzまで", "△ 設定したことを忘れると「なぜか遅いVM」になる"], color: "accent4" },
    { icon: "FaScaleBalanced", title: "シェア（Shares）", body: ["**取り合いのときの優先度**（比率）", "高・標準・低、または数値", "例：本番は高、検証は低"], color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.3, cols: 3, size: 13, titleSize: 16, gapP: 5 });
  D.text(s, "例：シェアが「本番 2000 ：検証 1000」で、CPUが足りなくなったとき", { x: 0.6, y: 5.35, w: 12, h: 0.35, size: 14, bold: true, margin: 0 });
  D.box(s, 0.6, 5.8, 8.09, 0.8, "本番VM：2/3", { fill: "accent1", color: "bg1", bold: true, size: 15, radius: 0.03 });
  D.box(s, 8.69, 5.8, 4.04, 0.8, "検証VM：1/3", { fill: "accent3", color: "bg1", bold: true, size: 15, radius: 0.03 });

  // ========== E ==========
  D.section("E", "VMの中のOS・DB・コンテナ", "ゲストOSの作業は物理と同じ。ただし「仮想ならでは」の注意点がいくつかある");

  s = D.slide("ゲストOSから見た仮想環境", "VMの中から**自分が仮想マシンかどうか**、どのハイパーバイザーの上にいるかを確認できる",
    "時刻は、ゲストOSの chrony でNTPサーバーと同期させるのが基本。ゲストツールによるホストとの時刻同期と二重にかけると、時刻が行ったり来たりすることがあるので、どちらか一方にする。ディスクやNICの名前はコントローラの種類で変わるため、テンプレートを作るときに統一しておく。");
  D.code(s, "$ systemd-detect-virt\nvmware                      # kvm / microsoft なども\n\n$ lscpu | grep -i hypervisor\nHypervisor vendor:  VMware\n\n$ lsblk -d -o NAME,SIZE,MODEL\nsda   40G  Virtual disk    # VMware PVSCSI / LSI\n\n$ ip -br link\nens192  UP  00:50:56:xx:xx:xx   # VMXNET3\n\n$ systemctl status vmtoolsd   # open-vm-tools\n$ systemctl status qemu-guest-agent   # KVMの場合", { x: 0.6, y: 1.85, w: 6.8, h: 5.0, size: 12, title: "ゲストOS（Rocky Linux）で確認" });
  await D.cards(s, [
    { title: "物理と同じこと", body: "FHS・権限・systemd・LVM・firewalld・SELinux・DBの設定。物理編②③の手順がそのまま使える", color: "accent1" },
    { title: "時刻同期は片方だけ", body: "ゲストの chrony でNTPと同期。ゲストツールのホスト時刻同期と二重にしない", color: "accent4" },
    { title: "名前がコントローラで変わる", body: "ディスク：sda / vda / nvme0n1、NIC：ens192 / enp1s0 / eth0。テンプレートで統一", color: "accent5" },
    { title: "ゲストツール", body: "open-vm-tools / qemu-guest-agent を入れて自動起動", color: "accent2" },
  ], { x: 7.7, y: 1.85, w: 5.03, h: 5.0, cols: 1, size: 12, titleSize: 14, gapY: 0.12 });

  s = D.slide("仮想ディスクを拡張する", "VMの設定で容量を増やしただけでは、ゲストOSの中は増えない。**外側から内側へ順番に**広げる",
    "growpart は cloud-utils-growpart パッケージに含まれるコマンドで、パーティションの末尾を空き領域いっぱいまで広げる。LVMを使っていれば、パーティション拡張の代わりに新しい仮想ディスクを追加して vgextend する方法もあり、こちらの方が安全で簡単なことが多い。拡張前にはスナップショットかバックアップを取っておく。");
  await D.flow(s, [
    { t: "VMの設定", d: "仮想ディスクを 40GB → 60GB に変更（ハイパーバイザー）", color: "accent2" },
    { t: "再認識", d: "ゲストに大きさの変化を認識させる", color: "accent5" },
    { t: "パーティション", d: "growpart で sda3 を末尾まで広げる", color: "accent1" },
    { t: "PV", d: "pvresize で LVM に伝える", color: "accent1" },
    { t: "LV＋FS", d: "lvextend -r で LV と XFS を同時に拡張", color: "accent1" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.3, size: 13, gap: 0.26, titleH: 0.42 });
  D.code(s, "echo 1 > /sys/class/block/sda/device/rescan   # 再認識\nlsblk                                          # sda が 60G になったか\ndnf -y install cloud-utils-growpart\ngrowpart /dev/sda 3                            # 3番目のパーティションを拡張\npvresize /dev/sda3\nlvextend -r -l +100%FREE /dev/rl/root          # / を空きいっぱいまで\ndf -h /", { x: 0.6, y: 4.35, w: 7.6, h: 2.5, size: 12, title: "コマンド" });
  await D.callout(s, "**もっと簡単な方法**：新しい仮想ディスクを追加し、`pvcreate` → `vgextend` → `lvextend -r`。既存のパーティションに触らないので安全", { x: 8.5, y: 4.35, w: 4.23, h: 1.4, kind: "tip", size: 13 });
  await D.callout(s, "拡張の前にスナップショットまたはバックアップ。シンの場合はデータストアの空きも確認", { x: 8.5, y: 5.9, w: 4.23, h: 0.95, kind: "warn", size: 12 });

  s = D.slide("仮想環境でのDB設計", "DBは仮想化の弱点（I/Oの共有・メモリ回収・スナップショット）の影響を受けやすい。**専用の配慮**をする",
    "DBのデータとトランザクションログを別々の仮想ディスク・別々の仮想SCSIコントローラに分けると、I/Oの待ち行列が分かれて性能が安定する。重要なDBではデータストアも分け、ログを低遅延のストレージに置く。ライセンスは製品ごとに仮想環境での数え方が異なり、ホストやクラスタ全体の物理コアが対象になる場合もあるため、導入前に必ず確認する。");
  D.rect(s, 0.6, 1.85, 6.1, 5.0, { fill: "bg2", round: true });
  D.text(s, "VM：db01（MariaDB）", { x: 0.8, y: 1.95, w: 5, h: 0.35, size: 15, bold: true, margin: 0 });
  const disks = [["コントローラ0（PVSCSI）", "OS 40GB（シン）", "/", "accent3"], ["コントローラ1（PVSCSI）", "データ 500GB（シック Eager）", "/var/lib/mysql", "accent1"], ["コントローラ2（PVSCSI）", "ログ 100GB（シック Eager）", "/var/lib/mysql-log", "accent2"], ["コントローラ3（PVSCSI）", "バックアップ 1TB（シン）", "/backup", "accent5"]];
  disks.forEach(([ct, d, m, c], i) => {
    const y = 2.45 + i * 1.05;
    D.box(s, 0.8, y, 2.4, 0.85, ct, { fill: "bg1", line: c, size: 11, bold: true });
    D.line(s, 3.25, y + 0.42, 3.55, y + 0.42, { color: c, width: 1.5, arrow: false });
    D.box(s, 3.6, y, 2.9, 0.85, `**${d}**\n${m}`, { fill: c, color: "bg1", size: 11 });
  });
  await D.cards(s, [
    { title: "ディスクを分ける", body: "用途ごとに別ディスク・別コントローラ", color: "accent1" },
    { title: "メモリは予約", body: "バルーニング・スワップの対象から外す", color: "accent2" },
    { title: "vCPUとNUMA", body: "1つのNUMAノードに収まる大きさに", color: "accent5" },
    { title: "スナップショットは短く", body: "差分があるとI/Oが遅くなる", color: "accent4" },
    { title: "ライセンスを確認", body: "ホスト全体のコアが対象の製品もある", color: "accent3" },
  ], { x: 7.0, y: 1.85, w: 5.73, h: 5.0, cols: 1, size: 12, titleSize: 14, gapY: 0.1 });

  s = D.slide("VMごとのバックアップのしくみ", "VMはファイルなので、**ゲストに入らずに丸ごと**バックアップできる。2回目以降は変わった部分だけ",
    "VMwareではバックアップソフトがvSphereのAPI（VADP）を使ってスナップショットを取り、その間に仮想ディスクを読み出す。CBT（変更ブロック追跡）で前回から変わったブロックだけを読むので、増分バックアップが速い。Hyper-VではRCTという同様の仕組みがある。DBやActive Directoryなどは、VSS（Windows）や事前・事後スクリプト（Linux）で整合性を取ってから取得する。");
  await D.flow(s, [
    { t: "静止化", d: "ゲストツール経由でアプリとファイルの書き込みを一瞬そろえる（VSSなど）", color: "accent5" },
    { t: "スナップショット", d: "その時点で元ディスクを読み取り専用にする", color: "accent1" },
    { t: "読み出し", d: "CBTで変わったブロックだけをバックアップ先へ", color: "accent2" },
    { t: "削除", d: "スナップショットを消して差分を統合", color: "accent4" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.4, size: 13, gap: 0.3, titleH: 0.42 });
  D.table(s, [
    ["戻し方", "内容", "使いどころ"],
    ["VMごと復元", "VMを丸ごと取得時点に戻す", "OS破損・ランサムウェア"],
    ["ファイル単位の復元", "必要なファイルだけ取り出す", "誤削除・設定の破損"],
    ["インスタントリカバリ", "バックアップ先から直接VMを起動", "すぐに業務を再開したい"],
    ["アプリ単位の復元", "DBのテーブルやADのオブジェクト", "対応製品で整合取得した場合"],
  ], { x: 0.6, y: 4.45, w: 8.6, colW: [2.1, 4.1, 2.4], size: 12, rowH: 0.42, boldFirst: true });
  await D.callout(s, "製品例：Veeam、Arcserve、Proxmox Backup Server、Windows Server バックアップ。**3-2-1ルール**（物理編②）は仮想でも同じ", { x: 9.5, y: 4.45, w: 3.23, h: 2.4, kind: "info", size: 12 });

  s = D.slide("コンテナの内部構造", "コンテナは**読み取り専用のイメージ層**の上に**書き込み層**を重ねたもの。消すと書き込み層も消える",
    "Linuxのnamespace（名前空間）がプロセス・ネットワーク・ファイルシステムなどの見え方を分け、cgroups がCPUやメモリの使用量を制限することで、軽量な隔離を実現している。DBのようにデータを残す必要があるものは、ボリュームに保存しないとコンテナを作り直したときにデータが消える。");
  D.layers(s, [
    { t: "ベースイメージ層（rockylinux/rockylinux:9）", fill: "accent3" },
    { t: "層：dnf install httpd", fill: "accent3", fillT: 20 },
    { t: "層：COPY index.html", fill: "accent3", fillT: 35 },
    { t: "書き込み層（コンテナごと・消える）", fill: "accent1" },
  ], { x: 0.6, y: 1.9, w: 5.6, h: 2.4, size: 13, gap: 0.08 });
  D.box(s, 0.6, 4.4, 5.6, 0.55, "ボリューム（コンテナの外に保存・消えない）", { fill: "accent2", color: "bg1", bold: true, size: 13 });
  D.table(s, [
    ["仕組み", "役割"],
    ["イメージ層（overlayfs）", "共通部分を複数のコンテナで共有して省容量"],
    ["namespace", "プロセス・NW・ファイルの見え方を分ける"],
    ["cgroups", "CPU・メモリの上限を決める"],
    ["ボリューム", "消えてはいけないデータの置き場"],
  ], { x: 0.6, y: 5.1, w: 5.6, colW: [2.45, 3.15], size: 12, rowH: 0.34, boldFirst: true });
  D.code(s, "# DBをコンテナで動かす（データはボリュームへ）\ndocker volume create dbdata\ndocker run -d --name db \\\n  -e MARIADB_ROOT_PASSWORD=******** \\\n  -v dbdata:/var/lib/mysql \\\n  -p 3306:3306 mariadb:10.11\n\ndocker ps                      # 動いているコンテナ\ndocker exec -it db mariadb -u root -p\ndocker volume inspect dbdata   # 実体の場所\n\n# 置き場所\n/var/lib/docker/overlay2/       # イメージ・書き込み層\n/var/lib/docker/volumes/dbdata/ # ボリューム\n/var/lib/containers/storage/    # Podman の場合", { x: 6.5, y: 1.85, w: 6.23, h: 5.0, size: 12, title: "Docker の例" });

  s = D.slide("まとめ", "次の **仮想編③** では、これらを使って**仮想化基盤とVMを設計・構築・テスト・運用**する手順を見る");
  await D.cards(s, [
    { icon: "FaFileLines", title: "VMはファイルとプロセス", body: ".vmx / .vmdk / .vhdx / .qcow2。動いているVMはホスト上の1プロセス", color: "accent1" },
    { icon: "FaLayerGroup", title: "ストレージは7段", body: "物理→RAID→LUN→データストア→仮想ディスク→ゲストのディスク→LVM・FS", color: "accent2" },
    { icon: "FaCamera", title: "シンとスナップショット", body: "どちらも容量を「後払い」。データストアの空きを監視し、スナップショットは早く消す", color: "accent4" },
    { icon: "FaNetworkWired", title: "仮想スイッチはL2スイッチ", body: "ポートグループ＝VLAN、アップリンク＝トランク。チーミングは物理側と組で", color: "accent5" },
    { icon: "FaGaugeHigh", title: "資源は分け合い", body: "CPU Ready・steal、メモリ回収の4段階。重要VMは予約、シェアで優先度", color: "accent1" },
    { icon: "FaDatabase", title: "VMの中は物理と同じ", body: "ただしDBはディスク分割・メモリ予約。コンテナのデータはボリュームへ", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 5.0, cols: 3, size: 13, titleSize: 15 });
};
