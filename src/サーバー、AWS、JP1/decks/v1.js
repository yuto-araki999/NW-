// 仮想サーバー編 ① 仮想化の概念と種類
const { seriesMap } = require("./common");

module.exports = async (D) => {
  let s;
  D.titleSlide({
    series: "仮想サーバー編 ①",
    title: "仮想化の概念と種類",
    subtitle: "1台の物理サーバーを、ソフトウェアで何台ものサーバーに分けて使う。そのしくみ・方式・製品・機能を整理する",
  });

  s = D.slide("このシリーズの全体像", "物理編の知識（CPU・メモリ・ストレージ・NW・OS）は、仮想化でも**そのまま土台になる**");
  await seriesMap(D, s, "v1");

  s = D.slide("この資料で学ぶこと", "仮想化は「物理サーバーの中にサーバーを作る技術」。**何が仮想になり、何が物理のまま残るか**を意識して読む");
  await D.steps(s, [
    { n: "01", t: "仮想化とは", d: "物理サーバーとの違い、メリットとデメリット、ホスト・ハイパーバイザー・ゲスト" },
    { n: "02", t: "仮想化の方式", d: "ホスト型・ハイパーバイザー型・コンテナ型、完全仮想化・準仮想化、VMとコンテナ" },
    { n: "03", t: "主な製品", d: "VMware vSphere・Hyper-V・KVM・Proxmox VE・Nutanix AHV、学習用ソフト" },
    { n: "04", t: "仮想化基盤の機能", d: "クラスタ、ライブマイグレーション、HA・DRS、スナップショット、オーバーコミット" },
    { n: "05", t: "クラウド・VPS・HCI", d: "オンプレ仮想化とVPS・クラウドの違い、IaaS/PaaS/SaaS、HCI" },
    { n: "06", t: "仕事と学び方", d: "物理と仮想で変わること・変わらないこと、学習ロードマップ" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.72, gap: 0.1, titleW: 2.7 });

  // ========== 01 ==========
  D.section("01", "仮想化とは", "1台の物理サーバーのCPU・メモリ・ディスク・NICを切り分けて、複数の「仮想マシン（VM）」に配る");

  s = D.slide("仮想化のイメージ", "物理サーバーが**一軒家**なら、仮想化は**マンション**。1つの建物を壁で仕切り、各部屋に別の住人が住む",
    "従来は「1台のサーバーに1つのOSと1つの役割」が基本だった。仮想化すると、ハイパーバイザーという専用ソフトが物理サーバーの資源を切り分け、それぞれのVMに独立したOSを入れて別々のサーバーとして動かせる。VM同士はお互いの存在を意識せず、1台の独立したマシンとして動く。");
  D.text(s, "これまで：1台に1つの役割", { x: 0.6, y: 1.85, w: 5.7, h: 0.4, size: 16, bold: true, color: "accent3", margin: 0 });
  ["Web", "DB", "ファイル"].forEach((t, i) => {
    const x = 0.6 + i * 1.95;
    D.box(s, x, 2.35, 1.75, 0.6, t, { fill: "accent3", color: "bg1", bold: true, size: 14 });
    D.box(s, x, 3.0, 1.75, 0.45, "OS", { fill: "bg2", bold: true, size: 13 });
    D.box(s, x, 3.5, 1.75, 1.1, "物理サーバー", { fill: "text2", color: "bg1", bold: true, size: 13 });
    D.text(s, "使用率 20〜30%", { x, y: 4.65, w: 1.75, h: 0.3, size: 12, bold: true, color: "accent4", align: "center", margin: 0 });
  });
  D.text(s, "仮想化後：1台を分けて使う", { x: 6.8, y: 1.85, w: 5.9, h: 0.4, size: 16, bold: true, color: "accent1", margin: 0 });
  ["Web", "DB", "ファイル"].forEach((t, i) => {
    const x = 6.8 + i * 1.98;
    D.box(s, x, 2.35, 1.85, 0.6, t, { fill: "accent1", color: "bg1", bold: true, size: 14 });
    D.box(s, x, 3.0, 1.85, 0.45, "ゲストOS", { fill: "bg2", bold: true, size: 13 });
  });
  D.box(s, 6.8, 3.5, 5.81, 0.5, "ハイパーバイザー", { fill: "accent6", color: "text1", bold: true, size: 14 });
  D.box(s, 6.8, 4.05, 5.81, 0.55, "物理サーバー 1台（使用率 60〜70%）", { fill: "text2", color: "bg1", bold: true, size: 13 });
  await D.cards(s, [
    { title: "物理サーバー", body: "CPU・メモリ・ディスクなどの実体を持つ機械。仮想化では「ホスト」と呼ぶ", color: "accent3" },
    { title: "ハイパーバイザー", body: "物理の資源を切り分け、各VMに配り、互いに干渉しないよう管理するソフト", color: "accent6" },
    { title: "仮想マシン（VM）", body: "ソフトウェアで作られたサーバー。中に普通のOS（ゲストOS）を入れて使う", color: "accent1" },
  ], { x: 0.6, y: 5.15, w: 12.13, h: 1.7, cols: 3, size: 13, titleSize: 15 });

  s = D.slide("なぜ仮想化するのか", "物理サーバーは**ピーク時に合わせて作るため、普段は資源が余りがち**。それを集約して無駄を減らす",
    "仮想化の効果は、台数削減によるコストや電力・設置スペースの削減だけではない。VMはソフトウェアなので、作成・複製・移動が数分ででき、別のホストへ移して業務を続けることもできる。古いOSで動くシステムをVMとして新しいハードウェアに移し、延命するのもよくある使い方。");
  await D.cards(s, [
    { icon: "FaCoins", title: "導入・更新コストの削減", body: "使用率が20〜30%程度の物理サーバーを集約し、台数を減らす", color: "accent1" },
    { icon: "FaBuilding", title: "設置スペースと電力の削減", body: "ラック・電気代・空調・保守の手間がまとめて減る", color: "accent2" },
    { icon: "FaTableColumns", title: "管理の一元化", body: "部署ごとにバラバラだったサーバーを1つの画面で管理できる", color: "accent5" },
    { icon: "FaBolt", title: "すぐ作れて、すぐ増やせる", body: "物理の調達には1か月程度かかることもあるが、VMなら数分。CPUやメモリも後から追加", color: "accent4" },
    { icon: "FaArrowsRotate", title: "障害・災害に強い", body: "別のホストへの移動（マイグレーション）や自動再起動で業務を早く再開できる", color: "accent1" },
    { icon: "FaClockRotateLeft", title: "古いシステムの延命", body: "古いOSの環境を丸ごとVMにして新しいハードへ移せる（P2V）", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 5.0, cols: 3, size: 13, titleSize: 15 });

  s = D.slide("デメリットと注意点", "便利な反面、**1台のホストに多くの卵を載せる**ことになる。設計と運用で弱点を補う",
    "VMスプロールとは、簡単に作れるがゆえにVMが無秩序に増え、使われないVMが資源を消費し続けたり、更新されずに脆弱性の温床になったりする状態。作成の申請ルールと台帳管理、定期的な棚卸しで防ぐ。");
  await D.cards(s, [
    { icon: "FaServer", title: "ホスト障害の影響が大きい", body: "物理サーバー1台が壊れると、その上の全VMが止まる → クラスタとHAで備える", color: "accent4" },
    { icon: "FaPeopleArrows", title: "リソースの取り合い", body: "1つのVMの高負荷が同じホストの他のVMに影響する（ノイジーネイバー）", color: "accent5" },
    { icon: "FaGaugeHigh", title: "性能のオーバーヘッド", body: "わずかに性能が落ちる。ホストの性能不足のまま集約すると大きく遅くなる", color: "accent1" },
    { icon: "FaShieldHalved", title: "セキュリティと管理の複雑化", body: "1台に複数のOS。VMの複製・移動が簡単な分、ポリシーをそろえにくい", color: "accent2" },
    { icon: "FaCubes", title: "VMスプロール", body: "VMが増えすぎ、不要なVMが資源を食い、更新されず放置される", color: "accent4" },
    { icon: "FaFileContract", title: "ライセンスが複雑", body: "OS・DB・仮想化製品ごとに数え方が違う（物理コア・VM数・ホスト単位）", color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 5.0, cols: 3, size: 13, titleSize: 15 });

  s = D.slide("構成要素：ホスト・ハイパーバイザー・ゲスト", "VMの中から見ると、**本物そっくりの「仮想ハードウェア」**が見えている",
    "ゲストOSには、仮想ハードウェアを効率よく使うための専用ドライバや管理ツール（VMware Tools、Hyper-V統合サービス、qemu-guest-agentなど）を入れる。これがないと、ネットワークやディスクが遅かったり、ホストから正常にシャットダウンできなかったりする。");
  D.layers(s, [
    { t: "物理ハードウェア：CPU 32コア ／ メモリ 512GB ／ SSD ／ NIC × 4", fill: "accent3" },
    { t: "ハイパーバイザー（ESXi ／ Hyper-V ／ KVM）", fill: "accent6", color: "text1" },
  ], { x: 0.6, y: 5.2, w: 7.4, h: 1.65, size: 14, gap: 0.1 });
  const vms = [["web01", "Rocky Linux\n＋ httpd", "accent1"], ["ad01", "Windows Server\n＋ AD", "accent5"], ["db01", "Rocky Linux\n＋ MariaDB", "accent2"]];
  vms.forEach(([n, d, c], i) => {
    const x = 0.6 + i * 2.5;
    D.rect(s, x, 1.85, 2.4, 3.2, { fill: c, fillT: 85, round: true });
    D.text(s, "VM：" + n, { x: x + 0.1, y: 1.92, w: 2.2, h: 0.4, size: 14, bold: true, color: c, margin: 0 });
    D.box(s, x + 0.12, 2.35, 2.16, 0.9, d, { fill: c, color: "bg1", bold: true, size: 12 });
    D.text(s, "vCPU 2 ／ 4GB\n仮想ディスク 40GB\n仮想NIC", { x: x + 0.12, y: 3.35, w: 2.16, h: 1.6, size: 12, margin: 0 });
  });
  D.table(s, [
    ["用語", "意味"],
    ["ホスト", "VMを動かしている物理サーバー"],
    ["ゲスト（VM）", "ホストの上で動く仮想マシン"],
    ["ゲストOS", "VMの中にインストールしたOS"],
    ["vCPU", "VMに割り当てた仮想CPU"],
    ["仮想ディスク", "VMのディスク。実体はホスト側のファイル"],
    ["仮想NIC / 仮想スイッチ", "VMのネットワークカードと、それをつなぐホスト内のスイッチ"],
    ["ゲストツール", "VMware Tools・統合サービス・qemu-guest-agent"],
  ], { x: 8.3, y: 1.85, w: 4.43, colW: [1.7, 2.73], size: 12, rowH: 0.6, boldFirst: true });

  // ========== 02 ==========
  D.section("02", "仮想化の方式", "どこにハイパーバイザーを置くか、OSを丸ごと仮想化するか、アプリだけを切り分けるか");

  s = D.slide("ホスト型・ハイパーバイザー型・コンテナ型", "**ホストOSを経由するか**、**ゲストOSを持つか**で3つに分かれる。業務の仮想化基盤はハイパーバイザー型",
    "ホスト型はWindowsやmacOSの上にアプリとして入れるので手軽だが、ホストOSを経由する分だけ遅い。ハイパーバイザー型はハードウェアの上に直接入れるため速く、業務で使われる。コンテナ型はゲストOSを持たず、ホストOSのカーネルを共有してアプリを隔離するので軽くて速いが、ホストと違う種類のOSは動かせない。");
  const cols = [
    { t: "ホスト型（タイプ2）", c: "accent3", L: [["アプリ", "accent1"], ["ゲストOS", "accent5"], ["仮想化ソフト", "accent6"], ["ホストOS（Windows等）", "accent3"], ["ハードウェア", "text2"]], ex: "VirtualBox、VMware Workstation Pro、UTM", pro: "◎ PCに入れてすぐ試せる", con: "△ ホストOS経由で遅い" },
    { t: "ハイパーバイザー型（タイプ1）", c: "accent1", L: [["アプリ", "accent1"], ["ゲストOS", "accent5"], ["ハイパーバイザー", "accent6"], ["ハードウェア", "text2"]], ex: "VMware ESXi、Hyper-V、KVM、Nutanix AHV", pro: "◎ 速く、業務の基盤に使える", con: "△ 対応ハードウェアの確認が必要" },
    { t: "コンテナ型", c: "accent2", L: [["アプリ", "accent1"], ["コンテナエンジン", "accent6"], ["ホストOS（Linux）", "accent3"], ["ハードウェア", "text2"]], ex: "Docker、Podman、Kubernetes", pro: "◎ 軽い・起動が秒単位・複製が簡単", con: "△ ホストと違う種類のOSは動かない" },
  ];
  cols.forEach((col, i) => {
    const x = 0.6 + i * 4.1, w = 3.9;
    D.rect(s, x, 1.85, w, 5.0, { fill: "bg2", round: true });
    D.text(s, col.t, { x: x + 0.15, y: 1.95, w: w - 0.3, h: 0.4, size: 15, bold: true, color: col.c, margin: 0 });
    const n = col.L.length, lh = 0.48;
    col.L.forEach(([t, c], k) => {
      const y = 2.45 + (5 - n) * (lh + 0.06) + k * (lh + 0.06);
      D.box(s, x + 0.2, y, w - 0.4, lh, t, { fill: c, color: c === "accent6" ? "text1" : "bg1", bold: true, size: 12, radius: 0.03 });
    });
    D.text(s, [`**例**：${col.ex}`, col.pro, col.con], { x: x + 0.15, y: 5.25, w: w - 0.3, h: 1.5, size: 12, bullet: false, margin: 0, gap: 4 });
  });

  s = D.slide("完全仮想化・準仮想化・ハードウェア支援", "「ゲストOSに手を入れるか」と「CPUが手伝うか」の違い。**今はハードウェア支援＋準仮想化ドライバ**が標準",
    "Intel VT-x や AMD-V はCPU自身が仮想化を手伝う機能で、これがあるおかげでゲストOSを改造せずに高速に動かせる。さらにメモリの変換を手伝うEPT／NPT、デバイスを直接VMに渡すVT-d／AMD-Vi（IOMMU）がある。BIOSで無効になっているとハイパーバイザーが動かないので、構築前に有効化を確認する。");
  await D.cards(s, [
    { icon: "FaClone", title: "完全仮想化", body: ["ゲストOSを**改造せずに**動かす", "ゲストは仮想環境だと気づかない", "昔はソフトで命令を置き換えて遅かった"], color: "accent3" },
    { icon: "FaHandshake", title: "準仮想化", body: ["ゲストOSが仮想環境を**知っていて協力**する", "ハイパーバイザーに直接お願い（ハイパーコール）", "例：Xen の PV。今は**ドライバ単位**で使う（virtio、VMXNET3、PVSCSI）"], color: "accent2" },
    { icon: "FaMicrochip", title: "ハードウェア支援", body: ["CPUが仮想化を手伝う：**Intel VT-x / AMD-V**", "メモリ：EPT / NPT", "デバイス直結：VT-d / AMD-Vi（IOMMU）", "**BIOSで有効化が必要**"], color: "accent1" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.6, cols: 3, size: 13, titleSize: 16, gapP: 5 });
  D.code(s, "# Linux で CPU の仮想化支援を確認（vmx=Intel, svm=AMD）\ngrep -E -c 'vmx|svm' /proc/cpuinfo     # 0 なら無効か非対応\nlscpu | grep -i virtualization          # Virtualization: VT-x", { x: 0.6, y: 5.65, w: 12.13, h: 1.2, size: 13 });

  s = D.slide("モノリシック型とマイクロカーネル型", "ハイパーバイザー型の中でも、**ドライバをどこに置くか**で2つの設計がある",
    "モノリシック型はハイパーバイザー自身がドライバを持つため、メーカーの互換性リスト（HCL）に載ったハードウェアでないと動かないことがある。マイクロカーネル型のHyper-Vは、管理用の親パーティション（Windows Server）がドライバを持つため、Windowsが動くハードウェアなら幅広く使える。KVMはLinuxカーネル自体をハイパーバイザーにする方式で、Linuxのドライバをそのまま使える。");
  const arch = [
    { t: "モノリシック型", ex: "VMware ESXi", c: "accent1", top: [["VM", "accent1"], ["VM", "accent1"], ["VM", "accent1"]], hv: "ハイパーバイザー＋ドライバ", note: ["ハイパーバイザーがドライバを持つ", "◎ シンプルで速い", "△ 対応ハードウェアが限られる（HCLを確認）"] },
    { t: "マイクロカーネル型", ex: "Microsoft Hyper-V", c: "accent5", top: [["親（管理OS）\nドライバ", "accent3"], ["子VM", "accent5"], ["子VM", "accent5"]], hv: "ハイパーバイザー（最小限）", note: ["ドライバは親パーティションが持つ", "◎ Windowsが動くハードなら広く対応", "△ 親OSの更新・再起動が必要"] },
    { t: "Linuxカーネル型", ex: "KVM", c: "accent2", top: [["VM\n(qemu)", "accent2"], ["VM\n(qemu)", "accent2"], ["Linuxの\nプロセス", "accent3"]], hv: "Linuxカーネル＋KVMモジュール", note: ["Linux自体がハイパーバイザーになる", "◎ Linuxのドライバと道具がそのまま使える", "VM1台＝Linuxのプロセス1つ"] },
  ];
  arch.forEach((a, i) => {
    const x = 0.6 + i * 4.1, w = 3.9;
    D.rect(s, x, 1.85, w, 5.0, { fill: "bg2", round: true });
    D.text(s, a.t, { x: x + 0.15, y: 1.95, w: w - 0.3, h: 0.4, size: 16, bold: true, color: a.c, margin: 0 });
    D.text(s, a.ex, { x: x + 0.15, y: 2.35, w: w - 0.3, h: 0.35, size: 13, bold: true, margin: 0 });
    a.top.forEach(([t, c], k) => D.box(s, x + 0.2 + k * 1.18, 2.85, 1.1, 0.95, t, { fill: c, color: "bg1", bold: true, size: 11, radius: 0.03 }));
    D.box(s, x + 0.2, 3.9, w - 0.4, 0.55, a.hv, { fill: "accent6", color: "text1", bold: true, size: 12, radius: 0.03 });
    D.box(s, x + 0.2, 4.55, w - 0.4, 0.45, "ハードウェア", { fill: "text2", color: "bg1", bold: true, size: 12, radius: 0.03 });
    D.text(s, a.note, { x: x + 0.15, y: 5.15, w: w - 0.3, h: 1.6, size: 12, margin: 0, gap: 4 });
  });

  s = D.slide("VMとコンテナの違い", "VMは**マシンを丸ごと**、コンテナは**アプリと必要なものだけ**を切り分ける",
    "コンテナはホストOSのカーネルを共有するため、Linuxのコンテナの中でWindowsのアプリを動かすことはできない。一方で起動は秒単位、イメージはMB単位と軽く、同じイメージからどこでも同じ環境を再現できる。Kubernetesは多数のコンテナを複数のサーバーにまたがって配置・監視・自動復旧させる仕組み。");
  D.table(s, [
    ["比べること", "仮想マシン（VM）", "コンテナ"],
    ["切り分ける単位", "OSを含むマシン全体", "アプリ＋ライブラリ（カーネルは共有）"],
    ["起動時間", "数十秒〜数分", "数秒"],
    ["大きさ", "GB単位", "MB単位"],
    ["分離の強さ", "強い（別カーネル）", "VMより弱い（同じカーネル）"],
    ["動かせるOS", "Linux・Windowsを混在できる", "ホストと同じ系統（Linux上ならLinux）"],
    ["向く用途", "業務システム・DB・AD・古いOSの延命", "Webアプリ・マイクロサービス・CI/CD"],
    ["代表的な道具", "ESXi・Hyper-V・KVM", "Docker・Podman・Kubernetes"],
  ], { x: 0.6, y: 1.85, w: 8.0, colW: [1.9, 3.0, 3.1], size: 14, rowH: 0.6, boldFirst: true });
  D.text(s, "よくある組み合わせ", { x: 8.9, y: 1.85, w: 3.8, h: 0.35, size: 15, bold: true, margin: 0 });
  D.layers(s, [
    { t: "物理サーバー", fill: "text2" },
    { t: "ハイパーバイザー", fill: "accent6", color: "text1" },
    { t: "VM（Rocky Linux）", fill: "accent5" },
    { t: "コンテナエンジン", fill: "accent3" },
  ], { x: 8.9, y: 3.45, w: 3.83, h: 2.7, size: 12, gap: 0.08 });
  ["web", "api", "job"].forEach((t, i) => D.box(s, 8.9 + i * 1.3, 2.3, 1.2, 1.05, "コンテナ\n" + t, { fill: "accent2", color: "bg1", bold: true, size: 12 }));
  D.text(s, "クラウドの多くもこの形", { x: 8.9, y: 6.3, w: 3.83, h: 0.4, size: 13, bold: true, color: "accent1", margin: 0 });

  // ========== 03 ==========
  D.section("03", "主な製品", "企業の仮想化基盤は VMware・Hyper-V・KVM 系が中心。ライセンス変更をきっかけに移行の検討も増えている");

  s = D.slide("主要なハイパーバイザー", "製品ごとに**管理ツール・クラスタ機能・ライセンス**が違う。仕組みの考え方は共通している",
    "VMwareは2023年11月にBroadcomに買収され、永続ライセンスの販売終了とサブスクリプション化、製品のバンドル化（VCF・VVF）が進んだ。これを機にHyper-V、Nutanix AHV、Proxmox VEなどへの移行を検討する企業が増えている。最新の条件は必ず各社の公式情報で確認する。");
  D.table(s, [
    ["製品", "種類", "管理ツール", "特徴・主な用途"],
    ["VMware vSphere\n（ESXi＋vCenter）", "モノリシック", "vCenter、Host Client", "企業の仮想化基盤で長く主流。vMotion・HA・DRSなど機能が成熟。買収後はコア単位のサブスクリプション（VCF・VVF）"],
    ["Microsoft Hyper-V", "マイクロカーネル", "Hyper-Vマネージャー、WAC、SCVMM", "Windows Serverの標準機能。フェールオーバークラスタと組み合わせる。Windows中心の環境と相性がよい"],
    ["KVM", "Linuxカーネル", "virsh、virt-manager、Cockpit", "Linux標準の仮想化。RHELや多くのクラウド・OpenStackの土台"],
    ["Proxmox VE", "KVM＋LXC", "Web画面（8006番ポート）", "Debianベースの無償OSS。クラスタ・HA・バックアップまで揃い、検証や学習にも人気"],
    ["Nutanix AHV", "KVMベース", "Prism", "HCI製品に組み込まれたハイパーバイザー。追加ライセンスなしで使える"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.4, 1.6, 2.6, 5.53], size: 13, rowH: 0.66, boldFirst: true });
  await D.callout(s, "**VMwareの最新ライセンスは公式情報で確認**：2023年の買収後、永続ライセンスは販売終了。物理コア数で数えるサブスクリプションに変わった", { x: 0.6, y: 6.15, w: 12.13, h: 0.7, kind: "warn", size: 13 });

  s = D.slide("学習・検証に使える仮想化ソフト", "手元のPCや中古サーバーで**本物の手触り**を得るのが一番の近道。無償で使えるものが多い",
    "VMware Workstation Pro は2024年11月から個人・商用を問わず無償で使えるようになった。Hyper-V は Windows 11 Pro 以上で有効化できる。Proxmox VE は余ったPCやミニPCに入れると、自宅に小さな仮想化基盤を作れる。ネストした仮想化（VMの中でハイパーバイザーを動かす）を使うと、1台のPCでESXiやHyper-Vのクラスタも試せる。");
  await D.cards(s, [
    { icon: "FaLaptop", title: "VirtualBox", body: ["Windows・macOS・Linuxで動く無償ソフト", "ホスト型。手軽に1台目のVMを作れる"], color: "accent3" },
    { icon: "FaDesktop", title: "VMware Workstation Pro", body: ["**個人・商用とも無償**（2024年11月〜）", "スナップショット・クローン・仮想NWが充実"], color: "accent1" },
    { icon: "FaWindows", title: "Hyper-V（Windows 11 Pro）", body: ["Windowsの機能として有効化", "Windows Serverの Hyper-V と操作がほぼ同じ"], color: "accent5" },
    { icon: "FaServer", title: "Proxmox VE", body: ["余ったPC・ミニPCに入れて自宅ラボ", "クラスタやHAも3台あれば体験できる"], color: "accent2" },
    { icon: "FaApple", title: "UTM（Apple シリコン Mac）", body: ["ARM版Linuxなどを動かせる無償ソフト", "x86のOSはエミュレーションで遅い"], color: "accent3" },
    { icon: "FaCloud", title: "クラウドの無料枠", body: ["AWS・Azure・Google Cloud", "使った分だけ課金。止め忘れに注意"], color: "accent4" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 5.0, cols: 3, size: 13, titleSize: 15 });

  // ========== 04 ==========
  D.section("04", "仮想化基盤の機能", "複数のホストを束ねると、「止めずに動かす」「壊れたら自動で立て直す」ができるようになる");

  s = D.slide("仮想化基盤のクラスタ構成", "VMのファイルを**共有ストレージ**に置き、複数のホストから見えるようにするのが基本形",
    "管理サーバー（vCenterなど）は複数のホストをまとめて管理し、クラスタ機能を動かす司令塔。管理サーバーが止まってもVM自体は動き続けるが、vMotionやDRSなどの機能は使えなくなる。ネットワークは管理・vMotion・ストレージ・VM用を分けて設計する（仮想編③）。");
  D.box(s, 4.85, 1.9, 3.6, 0.8, "管理サーバー（vCenter など）", { fill: "accent5", color: "bg1", bold: true, size: 14 });
  ["esx01", "esx02", "esx03"].forEach((h, i) => {
    const x = 1.4 + i * 3.7;
    D.rect(s, x, 3.1, 3.3, 1.85, { fill: "bg2", line: "accent3", round: true });
    D.text(s, "ホスト " + h, { x, y: 3.15, w: 3.3, h: 0.35, size: 13, bold: true, align: "center", margin: 0 });
    for (let k = 0; k < 3; k++) D.box(s, x + 0.15 + k * 1.03, 3.55, 0.95, 0.65, "VM", { fill: "accent1", color: "bg1", bold: true, size: 12 });
    D.box(s, x + 0.15, 4.3, 3.0, 0.5, "ハイパーバイザー", { fill: "accent6", color: "text1", bold: true, size: 12, radius: 0.03 });
    D.line(s, 6.65, 2.7, x + 1.65, 3.1, { color: "accent5", width: 1.2, dash: "dash" });
    D.line(s, x + 1.65, 4.95, 6.65, 5.6, { color: "accent2", width: 1.8 });
  });
  D.box(s, 3.15, 5.6, 7.0, 0.75, "共有ストレージ（SAN／NFS／vSAN）＝VMのファイル置き場", { fill: "accent2", color: "bg1", bold: true, size: 14 });
  D.text(s, "どのホストからでも同じVMのファイルが見える → ホストを越えてVMを動かせる", { x: 0.6, y: 6.45, w: 12.13, h: 0.4, size: 14, bold: true, color: "accent1", align: "center", margin: 0 });

  s = D.slide("ライブマイグレーション（vMotion）", "動いているVMを**止めずに**別のホストへ移す。ホストの保守作業でサービスを止めなくて済む",
    "メモリの内容を移している間にも書き換えは起きるので、変わった部分だけを繰り返し送り、差分が十分小さくなった瞬間にVMを一瞬止めて切り替える。利用者から見ると通信が一瞬遅れる程度で、セッションは切れない。ディスクも別のストレージへ移すのがストレージvMotion。");
  await D.flow(s, [
    { t: "準備", d: "移動先のホストに同じ形のVMの入れ物を用意" },
    { t: "メモリをコピー", d: "動かしたまま、メモリの内容を専用ネットワークで送る" },
    { t: "差分を再送", d: "コピー中に書き換わった部分だけを何度か送り直す" },
    { t: "一瞬止めて切替", d: "差分が小さくなったら一瞬停止し、移動先で再開" },
    { t: "完了", d: "通信先の切り替えをスイッチに知らせる（RARP）" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.55, size: 13, gap: 0.26, titleH: 0.45 });
  D.table(s, [
    ["必要な条件", "理由"],
    ["共有ストレージ（またはストレージも移す）", "ディスクの中身は両方のホストから見える必要がある"],
    ["CPUの互換性（EVC などでそろえる）", "世代の違うCPUだと、使える命令が違って動かなくなる"],
    ["vMotion用のネットワーク（10Gbps以上が目安）", "大量のメモリを短時間で送るため。業務通信とは分ける"],
    ["同じネットワーク（ポートグループ・VLAN）", "移動後もVMが同じIPで通信できるように"],
  ], { x: 0.6, y: 4.6, w: 12.13, colW: [5.0, 7.13], size: 13, rowH: 0.45 });

  s = D.slide("HA・DRS・FT", "ホストが壊れたら**自動で立て直す（HA）**、偏ったら**自動で均す（DRS）**、止まること自体を許さない**（FT）**",
    "HAはホストの故障を検知すると、そのホストで動いていたVMを別のホストで再起動する。VMは一度止まって再起動するので、OSの起動時間分のダウンタイムがある。FTは常に別ホストに影のVMを同時に動かしておき、故障時に瞬時に切り替えるが、使えるvCPU数などに制限があり、資源も2倍必要。");
  await D.cards(s, [
    { icon: "FaTruckMedical", title: "HA（高可用性）", body: ["ホストの故障を検知 → **他のホストでVMを再起動**", "停止時間 ＝ OSの起動時間（数分）", "そのぶん他ホストに空きを確保（N+1）"], color: "accent4" },
    { icon: "FaScaleBalanced", title: "DRS（負荷の自動分散）", body: ["ホスト間の負荷の偏りを見て、**vMotionで自動的に移動**", "VMを最初に置く場所も自動で選ぶ", "「このVM同士は別ホストに」というルールも設定できる"], color: "accent1" },
    { icon: "FaClone", title: "FT（フォールトトレランス）", body: ["別ホストで影のVMを**同時に動かし続ける**", "故障時に止まらずに切り替わる", "資源が2倍必要。使えるvCPU数に制限"], color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.0, cols: 3, size: 13, titleSize: 16, gapP: 5 });
  D.table(s, [
    ["機能", "VMware vSphere", "Hyper-V（Windows Server）", "KVM / Proxmox VE"],
    ["ライブマイグレーション", "vMotion", "ライブマイグレーション", "live migration（qm migrate）"],
    ["故障時の自動再起動", "vSphere HA", "フェールオーバークラスタ", "Proxmox HA（ha-manager）"],
    ["負荷の自動分散", "DRS", "SCVMMの動的最適化", "（外部ツール・手動）"],
  ], { x: 0.6, y: 5.05, w: 12.13, colW: [2.6, 2.7, 3.6, 3.23], size: 13, rowH: 0.45, boldFirst: true });

  s = D.slide("スナップショット・クローン・テンプレート", "VMはファイルなので、**時点を残す・丸ごと複製する・ひな形から量産する**ことが簡単にできる",
    "スナップショットを取ると、元のディスクは読み取り専用になり、以降の書き込みは差分ファイルにたまっていく。長く置くほど差分が大きくなり、性能低下や容量不足、削除（統合）時の長時間の負荷につながる。作業前に取り、確認が終わったら早めに削除するのが基本。");
  await D.cards(s, [
    { icon: "FaCamera", title: "スナップショット", body: ["ある時点の状態を保存し、いつでもその時点に戻せる", "使いどころ：パッチ適用やアップグレードの**直前**", "**バックアップではない**。数日以内に削除するのが目安"], color: "accent1" },
    { icon: "FaCopy", title: "クローン", body: ["VMを丸ごと複製する", "検証環境を本番と同じ構成で作るときに便利", "ホスト名・IP・固有IDの重複に注意"], color: "accent2" },
    { icon: "FaStamp", title: "テンプレート", body: ["OSと共通設定を済ませたひな形（ゴールデンイメージ）", "ここから何台でも同じ品質のVMを作れる", "一般化（sysprep など）してから保存"], color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.3, cols: 3, size: 13, titleSize: 16, gapP: 5 });
  await D.callout(s, "**スナップショットを残したまま放置しない**：差分ファイルが育ち続け、ディスクが遅くなり、データストアがあふれるとVMが止まる。定期的な棚卸しを運用に組み込む", { x: 0.6, y: 5.4, w: 12.13, h: 1.45, kind: "warn", size: 14 });

  s = D.slide("リソースの割り当てとオーバーコミット", "物理より多くの資源をVMに約束する**オーバーコミット**が仮想化の効率の源。ただしやりすぎると全員が遅くなる",
    "CPUはVMが常に全力で使うわけではないため、物理コア数より多いvCPUを割り当てても問題になりにくい。一般的なサーバーで物理コア1に対しvCPU 3〜4程度、重要なDBでは1対1に近づけるといった考え方がある。メモリはオーバーコミットすると回収のための仕組み（バルーニングやスワップ）が働き、急激に遅くなるため、本番ではあまり行わない。");
  D.rect(s, 0.6, 1.85, 6.2, 3.0, { fill: "bg2", round: true });
  D.text(s, "例：物理 32コアのホスト", { x: 0.8, y: 1.95, w: 5.8, h: 0.35, size: 15, bold: true, margin: 0 });
  for (let i = 0; i < 32; i++) D.rect(s, 0.85 + (i % 16) * 0.36, 2.45 + Math.floor(i / 16) * 0.36, 0.28, 0.28, { fill: "text2" });
  D.text(s, "物理コア 32", { x: 0.85, y: 3.2, w: 3, h: 0.3, size: 12, bold: true, margin: 0 });
  for (let i = 0; i < 48; i++) D.rect(s, 0.85 + (i % 24) * 0.24, 3.65 + Math.floor(i / 24) * 0.24, 0.18, 0.18, { fill: "accent1" });
  D.text(s, "VMに割り当てた vCPU 合計 96 ＝ 3：1（図は半分を表示）", { x: 0.85, y: 4.2, w: 5.8, h: 0.5, size: 12, bold: true, color: "accent1", margin: 0 });
  D.table(s, [
    ["資源", "オーバーコミット", "考え方の目安"],
    ["CPU", "しやすい", "一般サーバー 3〜4：1、重要DBは 1：1 に近づける"],
    ["メモリ", "本番では避ける", "足りなくなると回収処理が働き急に遅くなる"],
    ["ディスク", "シンプロビジョニングで可能", "実使用量の監視が必須（あふれるとVM停止）"],
  ], { x: 7.1, y: 1.85, w: 5.63, colW: [1.0, 1.9, 2.73], size: 12, rowH: 0.7, boldFirst: true });
  await D.cards(s, [
    { title: "vCPU は少なめから", body: "多すぎると全vCPU分の空きを待つ時間が増え、かえって遅くなる。足りなければ後から増やす", color: "accent1" },
    { title: "遅さのサイン", body: "CPU Ready（vSphere）やゲストの steal 時間が大きい＝ホストのCPUが取り合いになっている", color: "accent4" },
    { title: "予約・制限・シェア", body: "重要なVMは資源を予約し、優先度（シェア）を上げる。詳しくは仮想編②", color: "accent5" },
  ], { x: 0.6, y: 5.05, w: 12.13, h: 1.8, cols: 3, size: 13, titleSize: 15 });

  // ========== 05 ==========
  D.section("05", "クラウド・VPS・HCI", "仮想化は「技術」、クラウドやVPSはそれを使った「サービス」。誰がどこまで管理するかが違う");

  s = D.slide("オンプレ仮想化・VPS・クラウドの違い", "どれも中身は仮想化。違いは**持ち主・料金の払い方・自由度・責任の範囲**",
    "VPS（仮想専用サーバー）は、事業者の物理サーバーを仮想化して切り分けた1区画を、root権限付きで月額定額で借りるサービス。共用レンタルサーバーより自由度が高く、専用（物理）サーバーより安い。クラウドのVMは、使った分だけの従量課金で、ネットワークやストレージ、DBなどのサービスと組み合わせて使えるのが特徴。");
  D.table(s, [
    ["", "共用レンタルサーバー", "VPS", "クラウドのVM（IaaS）", "専用サーバー／ベアメタル", "オンプレ仮想化"],
    ["中身", "1台を多数で共用", "1台を仮想化して区画貸し", "巨大な仮想化基盤の一部", "物理1台を占有", "自社の物理＋ハイパーバイザー"],
    ["管理者権限", "なし", "root あり", "root あり", "root あり", "すべて自社"],
    ["料金", "月額・安い", "月額定額", "使った分（従量）", "月額・高め", "購入（資産）＋保守"],
    ["拡張", "プラン変更", "プラン変更", "数分で増減・自動拡張", "機器追加", "ハード追加"],
    ["向く用途", "小さなWebサイト", "個人・小規模の自由なサーバー", "変動の大きい業務・検証", "高性能・専有が必要な処理", "社内の基幹システム"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [1.35, 2.0, 2.0, 2.3, 2.2, 2.28], size: 13, rowH: 0.7, boldFirst: true });
  await D.callout(s, "**仮想化は技術、クラウドはサービス**。クラウドでも「OSから上は自分で管理する」範囲は、オンプレのVMとほぼ同じ", { x: 0.6, y: 6.05, w: 12.13, h: 0.8, kind: "point", size: 14 });

  s = D.slide("IaaS・PaaS・SaaS と責任の分担", "上に行くほど**お任せ**になる。自分たちが管理するのはどこまでかを、まず確認する",
    "IaaSでは仮想マシンまでを事業者が用意し、OSのパッチやミドルウェアの設定、データは利用者の責任になる。PaaSではOSやミドルウェアも事業者が管理し、利用者はアプリとデータに集中できる。SaaSは完成したソフトウェアを使うだけ。どのモデルでも、データとアカウントの管理は利用者の責任として残る。");
  const layersR = ["データ", "アプリ", "ミドルウェア", "OS", "仮想化", "サーバー・ストレージ・NW", "設備（建物・電源）"];
  const models = [["オンプレ", 7], ["IaaS", 4], ["PaaS", 2], ["SaaS", 1]];
  D.rect(s, 0.6, 2.4, 0.3, 0.3, { fill: "accent1", round: true, radius: 0.04 }); D.text(s, "自分たちで管理", { x: 1.0, y: 2.35, w: 1.7, h: 0.4, size: 13, bold: true, valign: "middle", margin: 0 });
  D.rect(s, 0.6, 2.9, 0.3, 0.3, { fill: "accent3", fillT: 40, round: true, radius: 0.04 }); D.text(s, "事業者が管理", { x: 1.0, y: 2.85, w: 1.7, h: 0.4, size: 13, bold: true, valign: "middle", margin: 0 });
  models.forEach(([m, own], i) => {
    const x = 2.85 + i * 2.0;
    D.text(s, m, { x, y: 2.3, w: 1.85, h: 0.4, size: 15, bold: true, align: "center", margin: 0 });
    layersR.forEach((L, k) => {
      const mine = k < own;
      D.box(s, x, 2.75 + k * 0.56, 1.85, 0.5, L, { fill: mine ? "accent1" : "accent3", fillT: mine ? 0 : 40, color: "bg1", bold: true, size: 11, radius: 0.03 });
    });
  });
  D.text(s, ["例", "**IaaS**：Amazon EC2、Azure Virtual Machines", "**PaaS**：Amazon RDS、Azure App Service", "**SaaS**：Microsoft 365、Salesforce"], { x: 10.95, y: 2.3, w: 1.85, h: 4.5, size: 12, margin: 0, gap: 8, bullet: false });
  D.text(s, "※ SaaSでもデータとアカウントの管理は利用者の責任", { x: 2.85, y: 6.75 - 0.05, w: 8, h: 0.3, size: 12, color: "accent3", margin: 0 });

  s = D.slide("HCI（ハイパーコンバージドインフラ）", "サーバーの内蔵ディスクをソフトウェアで束ねて**共有ストレージの代わり**にする。サーバーを足すだけで増やせる",
    "従来の3Tier構成は、サーバー・SANスイッチ・ストレージ装置をそれぞれ用意し、別々に設計・管理する必要があった。HCIは同じ形のx86サーバーを並べ、各サーバーの内蔵ディスクをソフトウェア定義ストレージ（SDS）で1つの共有ストレージに見せる。データは複数のノードに複製されるため、1台が壊れても失われない。");
  D.text(s, "従来の3Tier構成", { x: 0.6, y: 1.85, w: 5.8, h: 0.4, size: 16, bold: true, color: "accent3", margin: 0 });
  ["サーバー", "サーバー", "サーバー"].forEach((t, i) => D.box(s, 0.6 + i * 1.95, 2.35, 1.8, 0.7, t, { fill: "accent1", color: "bg1", bold: true, size: 13 }));
  D.box(s, 0.6, 3.25, 5.7, 0.6, "SANスイッチ × 2", { fill: "accent5", color: "bg1", bold: true, size: 13 });
  D.box(s, 0.6, 4.05, 5.7, 0.8, "ストレージ装置（RAID・コントローラ×2）", { fill: "accent2", color: "bg1", bold: true, size: 13 });
  D.text(s, "◎ 計算と容量を別々に増やせる　△ 機器が多く、設計・管理が専門的", { x: 0.6, y: 4.95, w: 5.7, h: 0.6, size: 12, margin: 0 });
  D.text(s, "HCI", { x: 6.85, y: 1.85, w: 5.8, h: 0.4, size: 16, bold: true, color: "accent1", margin: 0 });
  [0, 1, 2].forEach((i) => {
    const x = 6.85 + i * 1.98;
    D.rect(s, x, 2.35, 1.85, 1.9, { fill: "bg2", line: "accent1", round: true });
    D.box(s, x + 0.1, 2.45, 1.65, 0.5, "VM・計算", { fill: "accent1", color: "bg1", bold: true, size: 12 });
    D.box(s, x + 0.1, 3.02, 1.65, 0.48, "ハイパーバイザー", { fill: "accent6", color: "text1", bold: true, size: 11 });
    D.box(s, x + 0.1, 3.57, 1.65, 0.55, "内蔵SSD", { fill: "accent3", color: "bg1", bold: true, size: 12 });
    D.line(s, x + 0.92, 4.25, x + 0.92, 4.4, { color: "accent2", width: 2, arrow: false });
  });
  D.box(s, 6.85, 4.4, 5.81, 0.45, "ソフトウェアで束ねた共有ストレージ（vSAN・Nutanix など）", { fill: "accent2", color: "bg1", bold: true, size: 12 });
  D.text(s, "◎ 同じサーバーを足すだけで計算も容量も増える　△ 計算と容量を別々に増やしにくい", { x: 6.85, y: 4.95, w: 5.88, h: 0.6, size: 12, margin: 0 });
  D.table(s, [
    ["代表的な製品", "Nutanix（AHV / ESXi）、VMware vSAN、Azure Local（旧 Azure Stack HCI）、Proxmox VE ＋ Ceph"],
  ], { x: 0.6, y: 5.8, w: 12.13, colW: [2.2, 9.93], size: 13, rowH: 0.6, header: false, firstColFill: "accent1", firstColT: 85 });

  // ========== 06 ==========
  D.section("06", "仕事と学び方", "仮想化で変わるのは「OSより下」。OSから上の作業は物理とほぼ同じ");

  s = D.slide("物理と仮想で何が変わる？", "**OSより下は大きく変わり、OSから上はほぼ同じ**。物理編②③の知識はそのままVMの中で使える");
  D.table(s, [
    ["作業", "物理サーバー", "仮想サーバー（VM）"],
    ["調達", "見積・発注・納品で数週間〜1か月", "空きがあれば数分で作成"],
    ["物理作業", "ラッキング・配線・BMC・BIOS・RAID", "なし（ホストの構築時だけ）"],
    ["スペック変更", "部品の追加・交換（停止が必要）", "設定で vCPU・メモリ・ディスクを追加"],
    ["冗長化", "サーバーごとに設計（クラスタ・RAID）", "基盤のHA・vMotionに任せる部分が大きい"],
    ["バックアップ", "OS内のエージェントで取得", "VMごと丸ごと（イメージ）でも取得できる"],
    ["障害の切り分け", "ハードかOSか", "ゲストか・ホストか・ストレージか・仮想NWか"],
    ["OSから上の作業", "初期設定・ミドルウェア・テスト", "{{同じ}}（物理編②③の内容がそのまま使える）"],
    ["必要な知識", "ハードウェア・OS・NW", "＋ハイパーバイザー・共有ストレージ・仮想NW"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.4, 4.6, 5.13], size: 14, rowH: 0.55, boldFirst: true });

  s = D.slide("学習ロードマップ（仮想編）", "まずは**PCの中にVMを1台**。慣れたらハイパーバイザー型、クラスタ、コンテナ、クラウドへ広げる");
  await D.steps(s, [
    { t: "VMを1台作る", d: "VirtualBox / Workstation Pro に Rocky Linux を入れ、物理編③の初期設定を試す" },
    { t: "仮想NWを理解", d: "NAT・ブリッジ・ホストオンリーの違い。VM同士・PCとVMで通信させる" },
    { t: "スナップショット", d: "作業前に取って、失敗したら戻す。テンプレートとクローンで量産" },
    { t: "ハイパーバイザー型", d: "Proxmox VE や Hyper-V、ESXi を実機（またはネスト）に入れる" },
    { t: "クラスタとHA", d: "ホスト3台＋共有ストレージで、ライブマイグレーションとHAを体験" },
    { t: "コンテナ", d: "Docker / Podman でWebとDBを動かす。イメージとボリュームを理解" },
    { t: "クラウド", d: "AWS の EC2 でVMを作り、VPC・セキュリティグループと対応づける" },
  ], { x: 0.6, y: 1.85, w: 8.7, rowH: 0.62, gap: 0.08, titleW: 2.3, size: 13 });
  D.text(s, "目標にしやすい資格", { x: 9.6, y: 1.85, w: 3.13, h: 0.4, size: 15, bold: true, margin: 0 });
  await D.cards(s, [
    { title: "VCP-DCV", body: "VMware vSphere の資格", color: "accent1" },
    { title: "AZ-800 / 801", body: "Windows Server ハイブリッド管理", color: "accent5" },
    { title: "AWS SAA", body: "クラウド設計の基礎", color: "accent4" },
  ], { x: 9.6, y: 2.3, w: 3.13, h: 4.5, cols: 1, size: 13, titleSize: 14, gapY: 0.15 });

  s = D.slide("まとめ", "次の **仮想編②** では、VMの正体と、仮想ストレージ・仮想NW・リソース管理の中身を見る");
  await D.cards(s, [
    { icon: "FaBuilding", title: "仮想化は分けて使う技術", body: "ハイパーバイザーが物理資源を切り分け、VMに配る。使用率を上げて台数を減らす", color: "accent1" },
    { icon: "FaLayerGroup", title: "方式は3つ", body: "ホスト型（学習）・ハイパーバイザー型（業務）・コンテナ型（アプリ）", color: "accent2" },
    { icon: "FaMicrochip", title: "CPUの支援が前提", body: "VT-x / AMD-V をBIOSで有効化。ドライバは準仮想化（virtio・VMXNET3）", color: "accent5" },
    { icon: "FaServer", title: "製品は3系統", body: "VMware・Hyper-V・KVM系。ライセンスと管理ツールで選ぶ", color: "accent4" },
    { icon: "FaArrowsRotate", title: "クラスタで止めない", body: "共有ストレージ＋vMotion・HA・DRS。スナップショットはバックアップではない", color: "accent1" },
    { icon: "FaCloud", title: "クラウドも中身は仮想化", body: "IaaS・PaaS・SaaSで責任範囲が変わる。HCIは内蔵ディスクを束ねる", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 5.0, cols: 3, size: 13, titleSize: 15 });
};
