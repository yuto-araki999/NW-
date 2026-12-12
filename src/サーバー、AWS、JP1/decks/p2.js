// 物理サーバー編 ② 内部構造（ディレクトリ・ストレージ・DB）
const { seriesMap } = require("./common");

module.exports = async (D) => {
  let s;
  D.titleSlide({
    series: "物理サーバー編 ②",
    title: "サーバーの内部構造",
    subtitle: "ディレクトリ・ストレージ・DB ── 電源を入れてから動くまで、ファイルの置き場所、ディスクの束ね方、データベースの中身を順にほどく",
  });

  s = D.slide("このシリーズの全体像", "①で外側（部品・種類・冗長化）を見た。ここでは**サーバーの中身**をOS・ストレージ・DBの順に見る");
  await seriesMap(D, s, "p2");

  s = D.slide("サーバーを縦に切ってみる", "トラブルの多くは「どの層で起きているか」を見極めれば半分解決する。この資料はこの図を下から順に読む",
    "障害対応では、下の層から順に疑うのが基本。ディスクが見えていないのにアプリの設定を見直しても解決しない。逆に、アプリの設定ミスをハードウェア故障と勘違いすることもある。");
  D.layers(s, [
    { t: "ハードウェア（CPU・メモリ・ディスク・NIC）", fill: "accent3" },
    { t: "ファームウェア（UEFI/BIOS・RAIDコントローラ・BMC）", fill: "text2" },
    { t: "OSカーネル（プロセス・メモリ・デバイス管理）", fill: "accent5" },
    { t: "ファイルシステム（XFS・ext4・NTFS）とディレクトリ", fill: "accent2" },
    { t: "ミドルウェア（httpd・MariaDB・PostgreSQL）", fill: "accent1" },
    { t: "アプリとデータ", fill: "accent4" },
  ], { x: 0.6, y: 1.85, w: 7.2, h: 5.0, size: 15, gap: 0.1 });
  const parts = [
    { y: 1.85, h: 1.6, t: "C. データベース", d: "DBの仕組み・SQL・ファイル配置・バックアップ・冗長化", c: "accent1" },
    { y: 3.55, h: 1.6, t: "A. OSの中", d: "起動の流れ・ディレクトリ・権限・プロセスとサービス・ログ", c: "accent2" },
    { y: 5.25, h: 1.6, t: "B. ストレージ", d: "ディスク→RAID→パーティション→LVM→ファイルシステム→マウント", c: "accent5" },
  ];
  for (const p of parts) {
    D.rect(s, 8.1, p.y, 4.63, p.h, { fill: p.c, fillT: 88, round: true });
    D.text(s, p.t, { x: 8.3, y: p.y + 0.15, w: 4.2, h: 0.4, size: 17, bold: true, color: p.c, margin: 0 });
    D.text(s, p.d, { x: 8.3, y: p.y + 0.6, w: 4.2, h: p.h - 0.75, size: 14, margin: 0 });
  }

  // ========== A ==========
  D.section("A", "OSの中", "起動の流れ、ディレクトリの地図、ユーザーと権限、プロセスとサービス、ログ。Linuxを中心にWindowsとの対応も見る");

  s = D.slide("電源ONからログインまで", "起動は**リレー形式**。どこで止まったかが分かれば、どこを直せばいいかが分かる",
    "UEFI/BIOSの段階で止まるならハードウェアや設定、GRUBで止まるならブートローダやカーネル、systemdの途中で止まるならfstabやサービスの設定を疑う。Linuxでは journalctl -b でその回の起動ログを確認できる。");
  await D.flow(s, [
    { t: "電源ON\nPOST", d: "UEFI/BIOSが部品を自己診断。メモリ・CPUの異常はここで止まる", icon: "FaPowerOff" },
    { t: "RAID\n初期化", d: "コントローラが仮想ディスクを準備。OSから見える「1台のディスク」になる", icon: "FaLayerGroup" },
    { t: "ブート\nローダ", d: "GRUB2が /boot からカーネルを読む（Windowsはブートマネージャー）", icon: "FaCompactDisc" },
    { t: "カーネル\ninitramfs", d: "ドライバを読み込み、ルート（/）をマウント", icon: "FaMicrochip" },
    { t: "systemd\n（PID 1）", d: "fstabのマウント、ネットワーク、各サービスを起動", icon: "FaGears" },
    { t: "ログイン", d: "multi-user.target に到達。SSHやコンソールで入れる", icon: "FaRightToBracket" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.0, titleH: 0.7, size: 13, gap: 0.26 });
  D.table(s, [
    ["止まった場所", "よくある原因", "確認・対処"],
    ["POST・BIOS", "メモリ故障、起動順序の設定ミス", "BMCのハードウェアログ、BIOSのBoot設定"],
    ["GRUB", "カーネル更新の失敗、/boot の容量不足", "GRUB画面で前のカーネルを選んで起動"],
    ["systemd（emergency mode）", "/etc/fstab の書き間違い、ディスク未接続", "rootでログインし fstab を修正、mount -a で確認"],
  ], { x: 0.6, y: 5.05, w: 12.13, colW: [3.0, 4.4, 4.73], size: 13, rowH: 0.43, boldFirst: true });

  s = D.slide("カーネルとユーザー空間", "OSの中心は**カーネル**。私たちが打つコマンドやサービスは、カーネルにお願いして動いている",
    "Linuxでは「すべてはファイル」という考え方があり、ディスクは /dev/sda、CPU情報は /proc/cpuinfo のようにファイルとして見える。この性質のおかげで、cat や ls のような同じ道具でさまざまな情報を調べられる。");
  D.rect(s, 0.6, 1.85, 6.4, 5.0, { fill: "bg2", round: true });
  D.text(s, "ユーザー空間", { x: 0.8, y: 1.95, w: 3, h: 0.35, size: 14, bold: true, color: "accent1", margin: 0 });
  ["bash（シェル）", "sshd", "httpd", "mariadbd"].forEach((t, i) => D.box(s, 0.85 + i * 1.52, 2.4, 1.4, 0.75, t, { fill: "accent1", color: "bg1", bold: true, size: 13 }));
  D.box(s, 0.85, 3.4, 5.9, 0.55, "システムコール（ファイルを開く・通信する・メモリをください）", { fill: "bg1", line: "accent3", size: 13, bold: true });
  D.text(s, "カーネル空間", { x: 0.8, y: 4.1, w: 3, h: 0.35, size: 14, bold: true, color: "accent5", margin: 0 });
  ["プロセス管理", "メモリ管理", "ファイルシステム", "ネットワーク", "デバイスドライバ"].forEach((t, i) => D.box(s, 0.85 + (i % 3) * 1.98, 4.5 + Math.floor(i / 3) * 0.7, 1.85, 0.6, t, { fill: "accent5", color: "bg1", bold: true, size: 13 }));
  D.box(s, 0.85, 5.95, 5.9, 0.7, "ハードウェア", { fill: "accent3", color: "bg1", bold: true, size: 14 });
  await D.cards(s, [
    { title: "シェル", body: "人が打ったコマンドを解釈して実行するプログラム。Rocky Linux の標準は **bash**", color: "accent1" },
    { title: "デーモン（サービス）", body: "裏で動き続けるプログラム。名前の最後に d が付くことが多い（sshd・httpd・chronyd）", color: "accent2" },
    { title: "すべてはファイル", body: "ディスクは `/dev/sda`、CPU情報は `/proc/cpuinfo`。cat で中身を読める", color: "accent5" },
    { title: "uname -r", body: "動いているカーネルのバージョンを表示。更新後は再起動で切り替わる", color: "accent4" },
  ], { x: 7.3, y: 1.85, w: 5.43, h: 5.0, cols: 1, size: 13, titleSize: 15, gapY: 0.15 });

  s = D.slide("Linuxのディレクトリ構造", "すべては **/（ルート）** から始まる1本の木。どこに何を置くかは **FHS** という規約で決まっている",
    "Windowsのようにドライブごと（C: や D:）に分かれるのではなく、別のディスクも木のどこかの枝（マウントポイント）にぶら下げて使う。Rocky Linux 9 では /bin や /sbin は /usr/bin・/usr/sbin へのリンクになっている。");
  // ツリー
  D.box(s, 0.6, 1.9, 1.0, 0.6, "/", { fill: "text2", color: "bg1", bold: true, size: 22 });
  const tree = [
    ["/etc", "設定", "accent1"], ["/var", "変化するデータ", "accent2"], ["/home", "一般ユーザー", "accent5"], ["/root", "rootの家", "accent5"],
    ["/usr", "プログラム", "accent3"], ["/opt", "追加ソフト", "accent3"], ["/boot", "カーネル・GRUB", "accent4"],
    ["/tmp", "一時ファイル", "accent3"], ["/srv", "公開データ", "accent3"], ["/mnt", "一時マウント", "accent3"],
    ["/dev", "デバイス", "text2"], ["/proc", "カーネル情報", "text2"], ["/sys", "デバイス情報", "text2"], ["/run", "実行時情報", "text2"],
  ];
  const trunks = [1.1, 4.25];
  D.line(s, 1.6, 2.2, 4.25, 2.2, { color: "accent3", width: 1, arrow: false });
  tree.forEach(([d, t, c], i) => {
    const col = Math.floor(i / 7), row = i % 7;
    const tx = trunks[col], x = tx + 0.3, y = 2.65 + row * 0.6;
    D.line(s, tx, y + 0.24, x, y + 0.24, { color: "accent3", width: 1, arrow: false });
    D.chip(s, x, y, 0.95, 0.48, d, c, { size: 13 });
    D.text(s, t, { x: x + 1.0, y, w: 1.6, h: 0.48, size: 12, valign: "middle", margin: 0 });
  });
  D.line(s, trunks[0], 2.5, trunks[0], 2.65 + 6 * 0.6 + 0.24, { color: "accent3", width: 1, arrow: false });
  D.line(s, trunks[1], 2.2, trunks[1], 2.65 + 6 * 0.6 + 0.24, { color: "accent3", width: 1, arrow: false });
  D.code(s, "$ ls /\nafs  bin  boot  dev  etc  home  lib  lib64\nmedia  mnt  opt  proc  root  run  sbin\nsrv  sys  tmp  usr  var\n\n$ ls -l /bin\nlrwxrwxrwx. 1 root root 7 /bin -> usr/bin", { x: 7.35, y: 1.85, w: 5.38, h: 2.55, size: 12, title: "ルート直下を見る" });
  const legend = [["設定", "accent1"], ["変化するデータ", "accent2"], ["ユーザー", "accent5"], ["プログラム・一時", "accent3"], ["起動", "accent4"], ["仮想（カーネルが作る）", "text2"]];
  D.text(s, "色の意味", { x: 7.35, y: 4.6, w: 3, h: 0.35, size: 14, bold: true, margin: 0 });
  legend.forEach(([t, c], i) => { const x = 7.35 + (i % 2) * 2.7, y = 5.0 + Math.floor(i / 2) * 0.42; D.rect(s, x, y + 0.06, 0.28, 0.28, { fill: c, round: true, radius: 0.04 }); D.text(s, t, { x: x + 0.38, y, w: 2.3, h: 0.4, size: 13, valign: "middle", margin: 0 }); });
  await D.callout(s, "迷ったら「**設定は /etc、ログとデータは /var**」", { x: 7.35, y: 6.3, w: 5.38, h: 0.55, kind: "point", size: 13 });

  s = D.slide("各ディレクトリの役割", "特に **/etc と /var** は毎日のように触る。/var はあふれやすいので別の領域に分けることが多い");
  D.table(s, [
    ["ディレクトリ", "中身", "例", "実務での注意"],
    ["/etc", "設定ファイル", "/etc/httpd/conf/httpd.conf", "変更前に cp -p でバックアップ"],
    ["/var", "変化するデータ（ログ・DB・メール）", "/var/log、/var/lib/mysql", "肥大化しやすい。別パーティション推奨"],
    ["/home", "一般ユーザーのホーム", "/home/admin", "ユーザーデータ。容量制限を検討"],
    ["/root", "rootユーザーのホーム", "/root/.bash_history", "/home の中ではない"],
    ["/usr", "コマンド・ライブラリ（読み取り中心）", "/usr/bin、/usr/sbin、/usr/share", "パッケージが管理。手で触らない"],
    ["/opt", "パッケージ外の追加ソフト", "/opt/app", "自社アプリの置き場所に使う"],
    ["/boot", "カーネル・initramfs・GRUB", "vmlinuz-5.14.0-...", "容量が小さい。古いカーネルがたまる"],
    ["/tmp", "一時ファイル", "/tmp/xxx", "再起動などで消える前提"],
    ["/dev", "デバイスファイル", "/dev/sda、/dev/nvme0n1", "ディスクの名前はここで確認"],
    ["/proc・/sys", "カーネルが作る仮想ファイル", "/proc/meminfo、/proc/cpuinfo", "ディスク上には存在しない"],
    ["/run", "実行中の情報（PIDなど）", "/run/httpd/httpd.pid", "再起動で消える"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [1.7, 3.7, 3.4, 3.33], size: 13, rowH: 0.41, boldFirst: true });

  s = D.slide("覚えておきたい設定ファイル", "初期構築で触るファイルはほぼ決まっている。**場所と役割をセット**で覚える");
  D.table(s, [
    ["分類", "ファイル", "役割"],
    ["ホスト・ネットワーク", "/etc/hostname", "ホスト名"],
    ["", "/etc/hosts", "DNSを使わない名前解決（静的な対応表）"],
    ["", "/etc/resolv.conf", "参照するDNSサーバー（NetworkManagerが生成）"],
    ["", "/etc/NetworkManager/system-connections/", "IPアドレスなどの接続設定（.nmconnection）"],
    ["ユーザー", "/etc/passwd・/etc/shadow・/etc/group", "ユーザー一覧・パスワード（暗号化）・グループ"],
    ["", "/etc/sudoers（visudo で編集）", "sudoで管理者権限を使えるユーザー"],
    ["ディスク", "/etc/fstab", "起動時に自動マウントするファイルシステム"],
    ["サービス", "/etc/ssh/sshd_config", "SSHの設定（rootログイン禁止など）"],
    ["", "/etc/chrony.conf", "時刻同期先（NTPサーバー）"],
    ["", "/etc/rsyslog.conf", "ログの出力先・転送先"],
    ["セキュリティ", "/etc/selinux/config・/etc/firewalld/", "SELinuxのモード、ファイアウォール設定"],
    ["パッケージ", "/etc/yum.repos.d/", "dnfが使うリポジトリ（取得先）"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.3, 5.1, 4.73], size: 13, rowH: 0.385, firstColFill: "accent1", firstColT: 88 });

  s = D.slide("ログの読み方", "ログは**サーバーの日記**。何かあったら、まず時刻をそろえてログを見るのが鉄則",
    "journalctl は systemd が集めたログを見るコマンド。-u でサービスを絞る、-p err でエラー以上に絞る、-b で今回の起動以降に絞る、-f で流れ続けるログを追う。ログの時刻が信用できるよう、時刻同期（chrony）は最初に設定しておく。");
  D.text(s, "ログ1行の読み方", { x: 0.6, y: 1.85, w: 6, h: 0.4, size: 16, bold: true, margin: 0 });
  D.rect(s, 0.6, 2.3, 12.13, 0.75, { fill: "text2", round: true, radius: 0.05 });
  const seg = [["Nov 22 10:15:01", 1.95, "accent6", "いつ"], ["web01", 1.2, "accent6", "どのサーバー"], ["sshd[1234]:", 1.6, "accent6", "どのプロセス[PID]"], ["Accepted publickey for admin from 192.168.10.5", 6.4, "bg1", "何が起きた"]];
  let sx = 0.75;
  seg.forEach(([t, w, c, lab]) => {
    D.text(s, t, { x: sx, y: 2.38, w, h: 0.6, size: 14, color: c, margin: 0, valign: "middle", bold: c !== "bg1" });
    D.text(s, lab, { x: sx, y: 3.1, w, h: 0.32, size: 12, bold: true, color: "accent1", margin: 0 });
    sx += w + 0.1;
  });
  D.table(s, [
    ["ファイル", "中身"],
    ["/var/log/messages", "システム全般（まずここ）"],
    ["/var/log/secure", "ログイン・sudo・SSHの認証"],
    ["/var/log/cron", "定期実行の記録"],
    ["/var/log/dnf.log", "パッケージの更新履歴"],
    ["/var/log/httpd/", "Webのアクセス・エラー"],
    ["/var/log/mariadb/", "DBのエラーログ"],
  ], { x: 0.6, y: 3.6, w: 5.6, colW: [2.4, 3.2], size: 13, rowH: 0.43, boldFirst: true });
  D.code(s, "journalctl -u sshd        # サービスで絞る\njournalctl -p err -b      # 今回の起動のエラー\njournalctl -f             # 流れ続けるログを追う\ntail -f /var/log/messages # ファイルを追う\ngrep -i error /var/log/messages | tail", { x: 6.5, y: 3.6, w: 6.23, h: 2.1, size: 12, title: "よく使うコマンド" });
  await D.callout(s, "ログは **logrotate** で週単位などに切り替わり、古いものは圧縮・削除される（messages-20261122 など）", { x: 6.5, y: 5.9, w: 6.23, h: 0.95, kind: "info", size: 13 });

  s = D.slide("ユーザー・グループ・権限", "Linuxの権限は **所有者・グループ・その他** × **読む・書く・実行** の組み合わせ",
    "ディレクトリの x（実行）権限は「中に入れる」という意味で、これがないと中のファイルを読めない。rootは何でもできるため普段は一般ユーザーで作業し、必要なときだけ sudo を使う。誰がいつ sudo を使ったかは /var/log/secure に残る。");
  D.text(s, "/etc/passwd の1行", { x: 0.6, y: 1.85, w: 6, h: 0.35, size: 15, bold: true, margin: 0 });
  const pw = [["admin", "ユーザー名"], ["x", "パスワード\n（shadow）"], ["1000", "UID"], ["1000", "GID"], ["", "コメント"], ["/home/admin", "ホーム"], ["/bin/bash", "シェル"]];
  let px = 0.6;
  const pws = [0.85, 0.75, 0.65, 0.65, 0.7, 1.35, 1.1];
  pw.forEach(([t, lab], i) => {
    D.box(s, px, 2.25, pws[i], 0.55, t || "（空）", { fill: i % 2 ? "accent2" : "accent1", color: "bg1", bold: true, size: 12, radius: 0.02 });
    D.text(s, lab, { x: px, y: 2.85, w: pws[i], h: 0.6, size: 11, align: "center", margin: 0 });
    px += pws[i] + 0.04;
  });
  D.text(s, "権限の読み方", { x: 0.6, y: 3.6, w: 6, h: 0.35, size: 15, bold: true, margin: 0 });
  const perm = [["-", "種類", "text2"], ["rwx", "所有者", "accent1"], ["r-x", "グループ", "accent2"], ["---", "その他", "accent5"]];
  let qx = 0.6;
  perm.forEach(([t, lab, c]) => {
    D.box(s, qx, 4.0, t.length > 1 ? 1.3 : 0.6, 0.65, t, { fill: c, color: "bg1", bold: true, size: 18, radius: 0.02 });
    D.text(s, lab, { x: qx, y: 4.7, w: t.length > 1 ? 1.3 : 0.6, h: 0.3, size: 12, bold: true, align: "center", margin: 0 });
    qx += (t.length > 1 ? 1.3 : 0.6) + 0.08;
  });
  D.text(s, "＝ 750", { x: qx + 0.1, y: 4.0, w: 1.4, h: 0.65, size: 22, bold: true, color: "accent1", valign: "middle", margin: 0 });
  D.text(s, "r＝4　w＝2　x＝1 の合計。7＝rwx、5＝r-x、0＝---", { x: 0.6, y: 5.1, w: 6.4, h: 0.4, size: 13, margin: 0 });
  D.code(s, "chmod 750 /opt/app/run.sh   # 権限を数字で\nchmod g+w report.txt        # グループに書込を足す\nchown apache:apache /var/www/html/index.html\nusermod -aG wheel admin     # sudoできるグループへ\nid admin                    # 所属を確認", { x: 0.6, y: 5.55, w: 6.4, h: 1.3, size: 11 });
  await D.cards(s, [
    { title: "root と sudo", body: "rootは何でもできる管理者。普段は一般ユーザーで作業し、必要なときだけ `sudo`。Rocky Linuxでは **wheel** グループが sudo 可能", color: "accent4" },
    { title: "ディレクトリの x", body: "「中に入れる」という意味。r だけでは中のファイルを開けない", color: "accent1" },
    { title: "特殊な権限", body: "**SUID**（passwd が root 権限で動く）、**スティッキービット**（/tmp で他人のファイルを消せない）", color: "accent5" },
  ], { x: 7.3, y: 1.85, w: 5.43, h: 5.0, cols: 1, size: 13, titleSize: 15, gapY: 0.15 });

  s = D.slide("SELinux と firewalld：OSの中の2つの門番", "権限は合っているのに見られない ── そんなときは**SELinux**を、外から届かないときは**firewalld**を疑う",
    "SELinuxはファイルやプロセスに「ラベル」を付け、ラベルの組み合わせで許可・拒否を決める仕組み。Webの公開ディレクトリを /var/www/html 以外に作ると、ラベルが合わずに拒否されることがある。無効化（disabled）は最後の手段で、まずはラベルを直す。");
  await D.cards(s, [
    { icon: "FaUserShield", title: "SELinux（強制アクセス制御）", body: ["通常の権限（rwx）に加え、**ラベル**で許可を判断", "モード：Enforcing（拒否する）/ Permissive（記録だけ）/ Disabled", "Rocky Linux は Enforcing が標準", "拒否の記録：/var/log/audit/audit.log"], color: "accent4" },
    { icon: "FaShieldHalved", title: "firewalld（ファイアウォール）", body: ["外から届く通信をポート・サービス単位で許可", "**ゾーン**ごとにルールを持つ（public が標準）", "`--permanent` を付けないと再起動で消える", "設定後は `--reload` で反映"], color: "accent1" },
  ], { x: 0.6, y: 1.85, w: 6.4, h: 5.0, cols: 1, size: 13, titleSize: 16, gapY: 0.25, gapP: 5 });
  D.code(s, "$ getenforce\nEnforcing\n$ ls -Z /var/www/html/index.html\nunconfined_u:object_r:httpd_sys_content_t:s0 index.html\n$ restorecon -Rv /var/www/html   # ラベルを正しく戻す\n$ ausearch -m avc -ts recent     # 最近の拒否を確認", { x: 7.3, y: 1.85, w: 5.43, h: 2.45, size: 11, title: "SELinux" });
  D.code(s, "$ firewall-cmd --list-all\npublic (active)\n  services: cockpit dhcpv6-client ssh\n$ firewall-cmd --permanent --add-service=http\n$ firewall-cmd --reload", { x: 7.3, y: 4.5, w: 5.43, h: 2.35, size: 11, title: "firewalld" });

  s = D.slide("プロセスとサービス（systemd）", "サービスは **systemd** が起動・停止・自動起動を管理する。操作は `systemctl` に集約されている",
    "start は今すぐ起動、enable は次回起動時から自動起動。両方必要なことが多いので enable --now をよく使う。設定ファイルを変えたら restart（または対応していれば reload）で反映する。ユニットファイルを自分で直すときは /usr/lib ではなく /etc/systemd/system 側に置く。");
  D.table(s, [
    ["コマンド", "意味"],
    ["systemctl start httpd", "今すぐ起動"],
    ["systemctl stop httpd", "停止"],
    ["systemctl restart httpd", "再起動（設定を読み直す）"],
    ["systemctl reload httpd", "止めずに設定だけ読み直す"],
    ["systemctl enable --now httpd", "自動起動を有効にして今すぐ起動"],
    ["systemctl status httpd", "状態と直近のログ"],
    ["systemctl is-enabled httpd", "自動起動の有無"],
    ["systemctl list-units --failed", "失敗しているサービス一覧"],
  ], { x: 0.6, y: 1.85, w: 6.4, colW: [3.5, 2.9], size: 13, rowH: 0.45 });
  D.code(s, "$ systemctl status httpd\n● httpd.service - The Apache HTTP Server\n   Loaded: loaded (/usr/lib/systemd/system/httpd.service;\n           enabled; preset: disabled)\n   Active: active (running) since Sat 10:15:01 JST\n Main PID: 1234 (httpd)", { x: 7.3, y: 1.85, w: 5.43, h: 2.3, size: 11, title: "状態の見方" });
  D.table(s, [
    ["確認したいこと", "コマンド"],
    ["動いているプロセス", "ps aux | grep httpd"],
    ["CPU・メモリを食っているもの", "top（q で終了）"],
    ["どのポートで待ち受けているか", "ss -tlnp"],
    ["ユニットファイルの場所", "/usr/lib/systemd/system/"],
  ], { x: 7.3, y: 4.35, w: 5.43, colW: [2.6, 2.83], size: 12, rowH: 0.42 });
  await D.callout(s, "**start と enable は別物**。enable を忘れると再起動でサービスが上がらない", { x: 0.6, y: 6.05, w: 6.4, h: 0.8, kind: "warn", size: 13 });

  s = D.slide("Windows Server の中身", "考え方はLinuxと同じ。**置き場所と道具の名前が違う**だけ、と捉えると覚えやすい",
    "NTFSアクセス許可と共有アクセス許可は別物で、ネットワーク越しにアクセスする場合は両方が適用され、より厳しい方が効く。ローカルでログオンした場合はNTFSアクセス許可だけが効く。");
  D.table(s, [
    ["役割", "Windows Server", "Linuxでいうと"],
    ["OS本体", "C:\\Windows、C:\\Windows\\System32", "/usr、/boot"],
    ["アプリ", "C:\\Program Files、C:\\Program Files (x86)", "/usr、/opt"],
    ["アプリのデータ", "C:\\ProgramData", "/var/lib"],
    ["ユーザー", "C:\\Users\\<名前>", "/home"],
    ["設定", "レジストリ（HKLM\\SYSTEM・HKLM\\SOFTWARE）", "/etc"],
    ["hostsファイル", "C:\\Windows\\System32\\drivers\\etc\\hosts", "/etc/hosts"],
    ["ログ", "イベントログ（システム・アプリケーション・セキュリティ）", "/var/log、journalctl"],
    ["Web公開ディレクトリ", "C:\\inetpub\\wwwroot（IIS）", "/var/www/html"],
    ["サービス管理", "services.msc、Get-Service", "systemctl"],
    ["権限", "NTFSアクセス許可＋共有アクセス許可", "rwx、SELinux"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.4, 6.0, 3.73], size: 13, rowH: 0.43, boldFirst: true });

  // ========== B ==========
  D.section("B", "ストレージ", "物理ディスクが「/var/log」として使えるようになるまでには、いくつもの層がある");

  s = D.slide("ストレージの階層（全体像）", "物理ディスクから「ディレクトリ」までの6段。**どの層の話か**を意識すると設定もトラブルも整理できる",
    "LVMを使うと、パーティションの上にもう一段、柔軟に大きさを変えられる層が入る。Rocky Linuxのインストーラーは標準でLVMを使う。WindowsはLVMの代わりにディスクの管理（ダイナミックディスクや記憶域スペース）を使う。");
  const st = [
    ["① 物理ディスク", "SSD × 4本", "accent3", "lsblk（OSからは見えない場合も）"],
    ["② RAID（仮想ディスク）", "RAIDコントローラが束ねた1台", "text2", "コントローラのユーティリティ・BMC"],
    ["③ OSから見えるディスク", "/dev/sda", "accent5", "lsblk、fdisk -l"],
    ["④ パーティション", "sda1（EFI）sda2（/boot）sda3", "accent2", "parted、gdisk"],
    ["⑤ LVM（PV→VG→LV）", "rl-root、rl-var、rl-swap", "accent1", "pvs、vgs、lvs"],
    ["⑥ FS＋マウント", "XFS を / と /var に", "accent4", "df -h、findmnt"],
  ];
  st.forEach(([t, d, c, cmd], i) => {
    const y = 6.1 - i * 0.82;
    const w = 7.2 - i * 0.35, x = 0.6 + i * 0.175;
    D.box(s, x, y, w, 0.7, `**${t}**　${d}`, { fill: c, color: "bg1", size: 14, radius: 0.04 });
    D.text(s, cmd, { x: 8.2, y, w: 4.53, h: 0.7, size: 13, valign: "middle", margin: 0 });
  });
  D.text(s, "確認コマンド", { x: 8.2, y: 1.6, w: 4.5, h: 0.3, size: 12, bold: true, color: "accent3", margin: 0 });
  D.line(s, 7.95, 6.4, 7.95, 1.95, { color: "accent1", width: 2 });

  s = D.slide("ディスクの性能をはかる3つの数字", "ディスクの速さは1つの数字では表せない。**処理の種類に合った指標**を見る");
  const met = [["IOPS", "1秒あたりの読み書き回数", "DB・仮想基盤など小さなランダムI/O", "accent1"], ["スループット", "1秒あたりの転送量（MB/s）", "バックアップ・動画など大きな連続I/O", "accent2"], ["レイテンシ", "1回の読み書きにかかる時間（ms）", "体感の遅さに直結。DBで特に重要", "accent5"]];
  met.forEach(([t, d, u, c], i) => {
    const x = 0.6 + i * 4.1;
    D.rect(s, x, 1.85, 3.9, 2.3, { fill: c, fillT: 88, round: true });
    D.text(s, t, { x: x + 0.2, y: 1.95, w: 3.5, h: 0.7, size: 28, bold: true, color: c, margin: 0, valign: "middle" });
    D.text(s, d, { x: x + 0.2, y: 2.7, w: 3.5, h: 0.45, size: 15, bold: true, margin: 0 });
    D.text(s, u, { x: x + 0.2, y: 3.2, w: 3.5, h: 0.8, size: 13, margin: 0 });
  });
  await D.cards(s, [
    { title: "書き込みキャッシュ", body: "RAIDコントローラのメモリに一旦書いて「完了」を返す（ライトバック）。速いが停電時に消えるため、**バッテリー／フラッシュで保護**する", color: "accent1" },
    { title: "ライトスルー", body: "ディスクに書き終わってから完了を返す。安全だが遅い。キャッシュ保護が故障するとこちらに切り替わり、急に遅くなることがある", color: "accent4" },
    { title: "確認コマンド", body: "`iostat -x 1`（%util・await）、`iotop`。await（待ち時間）が大きいならディスクが詰まっている", color: "accent2" },
  ], { x: 0.6, y: 4.4, w: 12.13, h: 2.45, cols: 3, size: 13, titleSize: 15 });

  s = D.slide("RAIDレベル", "複数のディスクを束ねて**速さ・容量・耐障害性**のバランスを取る。代表は0・1・5・6・10",
    "RAID5の書き込みは、データとパリティの読み直しと書き直しで1回の書き込みに4回のI/Oが発生する（ライトペナルティ4）。RAID6は6、RAID1と10は2。書き込みが多いDBにはRAID10が好まれる。");
  const raids = [
    { n: "RAID 0", t: "ストライピング", disks: [["A1", "A3"], ["A2", "A4"]], cap: "容量 100%", ft: "故障に耐えない", c: "accent3" },
    { n: "RAID 1", t: "ミラーリング", disks: [["A1", "A2"], ["A1", "A2"]], cap: "容量 50%", ft: "1本まで", c: "accent2" },
    { n: "RAID 5", t: "分散パリティ", disks: [["A1", "B1", "P"], ["A2", "P", "C1"], ["P", "B2", "C2"]], cap: "容量 (n-1)/n", ft: "1本まで", c: "accent1" },
    { n: "RAID 6", t: "二重パリティ", disks: [["A1", "P", "Q"], ["A2", "B1", "P"], ["P", "B2", "Q"], ["Q", "Q", "B3"]], cap: "容量 (n-2)/n", ft: "2本まで", c: "accent5" },
    { n: "RAID 10", t: "ミラー＋ストライプ", disks: [["A1", "A3"], ["A1", "A3"], ["A2", "A4"], ["A2", "A4"]], cap: "容量 50%", ft: "各ペア1本まで", c: "accent4" },
  ];
  raids.forEach((r, i) => {
    const x = 0.6 + i * 2.47, w = 2.3;
    D.rect(s, x, 1.85, w, 4.95, { fill: "bg2", round: true });
    D.text(s, r.n, { x: x + 0.15, y: 1.95, w: w - 0.3, h: 0.45, size: 20, bold: true, color: r.c, margin: 0 });
    D.text(s, r.t, { x: x + 0.15, y: 2.4, w: w - 0.3, h: 0.35, size: 13, bold: true, margin: 0 });
    const n = r.disks.length, dw = (w - 0.3 - (n - 1) * 0.08) / n;
    r.disks.forEach((col, k) => {
      D.rect(s, x + 0.15 + k * (dw + 0.08), 2.85, dw, 1.6, { fill: "bg1", line: r.c, round: true, radius: 0.05 });
      col.forEach((blk, j) => D.box(s, x + 0.19 + k * (dw + 0.08), 2.92 + j * 0.48, dw - 0.08, 0.4, blk, { fill: /P|Q/.test(blk) ? "accent6" : r.c, color: /P|Q/.test(blk) ? "text1" : "bg1", size: 11, bold: true, radius: 0.02, margin: 0 }));
    });
    D.text(s, [`**${r.cap}**`, `故障：**${r.ft}**`], { x: x + 0.15, y: 4.6, w: w - 0.3, h: 0.8, size: 13, bullet: false, margin: 0, gap: 4 });
  });
  const use = ["一時データ・検証用。本番では使わない", "OS領域の定番（2本）", "容量効率がよい。読み込み中心", "大容量HDDで安心。書き込みは遅め", "DB・仮想基盤。速くて安全、容量半分"];
  use.forEach((u, i) => D.text(s, u, { x: 0.75 + i * 2.47, y: 5.45, w: 2.0, h: 1.25, size: 12, margin: 0 }));

  s = D.slide("容量計算・ホットスペア・リビルド", "RAIDは**壊れた後の復旧（リビルド）**まで含めて設計する。そして RAID はバックアップではない",
    "リビルド中は残りのディスクに高い負荷がかかり、同じ時期に買った同型のディスクが続けて壊れることもある。容量の大きいHDDほどリビルドに時間がかかるため、RAID5ではなくRAID6を選ぶ理由になる。");
  D.table(s, [
    ["SSD 1.92TB × 6本", "使える容量", "耐える故障"],
    ["RAID 5", "1.92 × 5 ＝ 9.6TB", "1本"],
    ["RAID 6", "1.92 × 4 ＝ 7.68TB", "2本"],
    ["RAID 10", "1.92 × 3 ＝ 5.76TB", "各ペア1本"],
  ], { x: 0.6, y: 1.85, w: 6.4, colW: [2.3, 2.5, 1.6], size: 14, rowH: 0.5, boldFirst: true });
  await D.flow(s, [
    { t: "故障", d: "1本が壊れ Degraded（縮退）。動き続ける", color: "accent4" },
    { t: "ホットスペア", d: "待機ディスクが自動で代わりに入る", color: "accent1" },
    { t: "リビルド", d: "データを作り直す（数時間〜数日）", color: "accent5" },
    { t: "交換", d: "壊れた1本を抜き差し交換", color: "accent2" },
  ], { x: 0.6, y: 4.15, w: 6.4, h: 2.7, size: 13, gap: 0.22 });
  await D.cards(s, [
    { icon: "FaLayerGroup", title: "よくある設計", body: ["OS：**RAID1**（SSD 2本）", "データ：**RAID5 / 6 / 10**（用途で選ぶ）", "＋ホットスペア1本"], color: "accent1" },
    { icon: "FaTriangleExclamation", title: "リビルド中は危険", body: ["残りのディスクに高負荷", "同時期購入の同型は続けて壊れやすい", "大容量HDDなら RAID6"], color: "accent4" },
    { icon: "FaBoxArchive", title: "RAIDはバックアップではない", body: ["誤削除・ウイルス・ファイル破損は全ディスクに即反映", "データを守るのはバックアップ"], color: "accent2" },
  ], { x: 7.3, y: 1.85, w: 5.43, h: 5.0, cols: 1, layout: "row", iconSize: 0.42, size: 13, titleSize: 15, gapY: 0.15 });

  s = D.slide("パーティションとブート方式", "ディスクを区切るのがパーティション。今は **UEFI ＋ GPT** が標準",
    "/var や /var/log を分けておくと、ログが増えすぎてもルート（/）が満杯にならず、OS全体が止まる事態を防げる。/home を分けるとユーザーのデータでシステム領域が圧迫されない。容量は用途と保存期間から見積もる。");
  D.table(s, [
    ["", "MBR（従来）", "GPT（現在の標準）"],
    ["最大ディスク容量", "2TB", "事実上無制限（8ZiB）"],
    ["パーティション数", "基本4つまで", "128個"],
    ["組み合わせ", "BIOS", "UEFI"],
    ["必要な領域", "なし", "EFI領域（/boot/efi）"],
  ], { x: 0.6, y: 1.85, w: 6.0, colW: [1.8, 1.65, 2.55], size: 13, rowH: 0.48, boldFirst: true });
  D.text(s, "Rocky Linux 9 の分割例（OS用 RAID1 480GB）", { x: 6.9, y: 1.85, w: 5.83, h: 0.4, size: 15, bold: true, margin: 0 });
  const parts2 = [["/boot/efi", "600MB", "FAT32", 0.55, "accent3"], ["/boot", "1GB", "XFS", 0.55, "accent3"], ["/", "50GB", "XFS（LVM）", 0.8, "accent1"], ["swap", "8GB", "（LVM）", 0.55, "accent5"], ["/var", "100GB", "XFS（LVM）", 0.8, "accent2"], ["/var/log", "50GB", "XFS（LVM）", 0.6, "accent2"], ["/home", "20GB", "XFS（LVM）", 0.55, "accent4"]];
  let py = 2.3;
  parts2.forEach(([m, sz, fs, h, c]) => {
    D.box(s, 6.9, py, 2.0, h - 0.06, m, { fill: c, color: "bg1", bold: true, size: 14, radius: 0.03 });
    D.text(s, `${sz}　${fs}`, { x: 9.05, y: py, w: 3.6, h: h - 0.06, size: 13, valign: "middle", margin: 0 });
    py += h;
  });
  await D.callout(s, "**/var と /var/log を分ける理由**：ログやDBがあふれても / が満杯にならず、OS全体が止まるのを防げる", { x: 0.6, y: 4.6, w: 6.0, h: 1.0, kind: "point", size: 14 });
  await D.callout(s, "swap は「メモリの予備」。容量はメモリの量と用途で決める（大容量メモリなら数GB〜で十分なことが多い）", { x: 0.6, y: 5.8, w: 6.0, h: 1.05, kind: "info", size: 13 });

  s = D.slide("LVM のしくみ", "ディスクを一度「プール」に溶かしてから切り出す。**あとから容量を増やせる**のが最大の利点",
    "lvextend に -r を付けると、論理ボリュームの拡張とファイルシステムの拡張（xfs_growfs）を一度に行える。XFSは縮小できないため、最初から大きく取りすぎないことも大切。");
  // 図
  D.box(s, 0.6, 5.8, 2.3, 0.85, "/dev/sdb\n（ディスク1）", { fill: "accent3", color: "bg1", bold: true, size: 13 });
  D.box(s, 3.2, 5.8, 2.3, 0.85, "/dev/sdc\n（ディスク2）", { fill: "accent3", color: "bg1", bold: true, size: 13 });
  D.box(s, 0.6, 4.75, 2.3, 0.7, "PV", { fill: "accent5", color: "bg1", bold: true, size: 15 });
  D.box(s, 3.2, 4.75, 2.3, 0.7, "PV", { fill: "accent5", color: "bg1", bold: true, size: 15 });
  D.box(s, 0.6, 3.6, 4.9, 0.8, "VG（datavg）＝ 容量のプール", { fill: "accent2", color: "bg1", bold: true, size: 15 });
  D.box(s, 0.6, 2.35, 2.0, 0.9, "LV\ndatalv", { fill: "accent1", color: "bg1", bold: true, size: 14 });
  D.box(s, 2.75, 2.35, 1.4, 0.9, "LV\nbklv", { fill: "accent1", color: "bg1", bold: true, size: 14 });
  D.box(s, 4.3, 2.35, 1.2, 0.9, "空き", { fill: "bg2", line: "accent1", color: "accent1", bold: true, size: 14 });
  D.text(s, "→ mkfs.xfs して /data にマウント", { x: 0.6, y: 1.9, w: 5, h: 0.35, size: 13, bold: true, color: "accent1", margin: 0 });
  D.table(s, [
    ["段階", "用語", "作るコマンド", "確認"],
    ["1", "PV（物理ボリューム）", "pvcreate /dev/sdb", "pvs"],
    ["2", "VG（ボリュームグループ）", "vgcreate datavg /dev/sdb /dev/sdc", "vgs"],
    ["3", "LV（論理ボリューム）", "lvcreate -n datalv -L 500G datavg", "lvs"],
    ["4", "ファイルシステム", "mkfs.xfs /dev/datavg/datalv", "blkid"],
    ["5", "マウント", "mount /dev/datavg/datalv /data", "df -h"],
  ], { x: 5.9, y: 1.85, w: 6.83, colW: [0.6, 2.2, 3.23, 0.8], size: 12, rowH: 0.48 });
  D.code(s, "# 容量が足りなくなったら（オンラインで拡張できる）\nvgextend datavg /dev/sdd            # ディスクを足す\nlvextend -r -L +200G /dev/datavg/datalv  # LVとFSを同時に拡張", { x: 5.9, y: 4.95, w: 6.83, h: 1.25, size: 12 });
  await D.callout(s, "**XFSは縮小できない**。空きはVGに残しておく", { x: 5.9, y: 6.3, w: 6.83, h: 0.55, kind: "warn", size: 13 });

  s = D.slide("ファイルシステムとマウント", "ファイルシステムは**データの並べ方のルール**。作った領域はディレクトリに**マウント**して初めて使える",
    "inodeはファイルの属性（所有者・権限・サイズ・データの位置）を記録する管理情報。小さなファイルが大量にあると、容量は空いているのにinodeを使い切って書き込めなくなる。df -i で確認できる。");
  D.table(s, [
    ["種類", "使われる場所", "特徴"],
    ["XFS", "RHEL / Rocky Linux 標準", "大容量に強い。縮小不可"],
    ["ext4", "Ubuntu などの標準", "実績が多い。縮小可"],
    ["NTFS", "Windows Server", "ACL・暗号化・圧縮"],
    ["ReFS", "Windows Server（大容量）", "破損に強い。起動用は不可"],
    ["FAT32", "EFI領域（/boot/efi）", "UEFIが読む単純な形式"],
  ], { x: 0.6, y: 1.85, w: 6.6, colW: [1.1, 2.75, 2.75], size: 13, rowH: 0.48, boldFirst: true });
  D.text(s, "/etc/fstab の1行", { x: 7.5, y: 1.85, w: 5.2, h: 0.35, size: 15, bold: true, margin: 0 });
  const fst = [["UUID=3f2a…", "何を（デバイス）", 1.6], ["/data", "どこに", 0.85], ["xfs", "種類", 0.7], ["defaults", "オプション", 1.15], ["0 0", "dump / fsck", 0.75]];
  let fx = 7.5;
  fst.forEach(([t, lab, w], i) => {
    D.box(s, fx, 2.25, w, 0.55, t, { fill: i % 2 ? "accent2" : "accent1", color: "bg1", bold: true, size: 12, radius: 0.02, margin: 0 });
    D.text(s, lab, { x: fx, y: 2.85, w, h: 0.5, size: 11, align: "center", margin: 0 });
    fx += w + 0.05;
  });
  D.code(s, "blkid /dev/datavg/datalv   # UUIDを調べる\nvi /etc/fstab              # 1行追加\nmount -a                   # 書いた内容で全部マウント\nfindmnt /data              # マウントされたか確認", { x: 7.5, y: 3.45, w: 5.23, h: 1.55, size: 12 });
  await D.callout(s, "fstabを書き間違えると**次の起動で emergency mode** になり、SSHでも入れない。必ず `mount -a` で確かめてから再起動。外付けなど無くても起動させたい領域には `nofail`", { x: 7.5, y: 5.2, w: 5.23, h: 1.65, kind: "warn", size: 13 });
  await D.callout(s, "**inode**：ファイルの管理情報。小さなファイルが大量にあると、容量は空いているのに書けなくなる（`df -i`）", { x: 0.6, y: 5.05, w: 6.6, h: 0.95, kind: "info", size: 13 });
  await D.callout(s, "Windowsはマウントの代わりに**ドライブレター**（C:、D:）を割り当てる。フォルダへのマウントも可能", { x: 0.6, y: 6.1, w: 6.6, h: 0.75, kind: "info", size: 13 });

  s = D.slide("容量とI/Oを確認するコマンド", "「ディスクがいっぱい」「遅い」はサーバー障害の定番。**確認の順番**を体で覚えておく");
  D.code(s, "$ lsblk\nNAME            SIZE TYPE MOUNTPOINT\nsda             480G disk\n├─sda1          600M part /boot/efi\n├─sda2            1G part /boot\n└─sda3        478G part\n  ├─rl-root      50G lvm  /\n  ├─rl-swap       8G lvm  [SWAP]\n  └─rl-var      100G lvm  /var\nsdb             5.8T disk\n└─datavg-datalv 5.8T lvm  /data", { x: 0.6, y: 1.85, w: 6.0, h: 3.6, size: 12, title: "ディスクの木構造を見る" });
  D.code(s, "$ df -h\nFilesystem              Size  Used Avail Use% Mounted on\n/dev/mapper/rl-root      50G   12G   39G  24% /\n/dev/mapper/rl-var      100G   96G  4.0G  96% /var\n/dev/mapper/datavg-datalv 5.8T 1.2T 4.6T  21% /data", { x: 6.85, y: 1.85, w: 5.88, h: 1.75, size: 11, title: "使用率を見る" });
  D.table(s, [
    ["調べたいこと", "コマンド"],
    ["どのディレクトリが大きいか", "du -sh /var/* | sort -h"],
    ["削除したのに容量が減らない", "lsof | grep deleted"],
    ["inodeの枯渇", "df -i"],
    ["I/Oの詰まり", "iostat -x 1"],
  ], { x: 6.85, y: 3.75, w: 5.88, colW: [2.9, 2.98], size: 13, rowH: 0.42 });
  await D.steps(s, [
    { t: "df -h", d: "どこが満杯か" },
    { t: "du -sh", d: "何が大きいか" },
    { t: "対処", d: "ログ削除・圧縮、LV拡張" },
  ], { x: 0.6, y: 5.65, w: 6.0, rowH: 0.34, gap: 0.05, titleW: 1.3, size: 13, titleSize: 13 });
  await D.callout(s, "使用中のログを `rm` しても、書き込み中のプロセスが掴んでいる間は容量が戻らない。**「> ファイル名」で空にする**か、サービスを再起動する", { x: 6.85, y: 6.0, w: 5.88, h: 0.85, kind: "warn", size: 12 });

  s = D.slide("共有ストレージ：DAS・NAS・SAN", "サーバーの外にディスクを置く方法は3つ。**ブロック**で渡すか**ファイル**で渡すかが分かれ目",
    "ブロックストレージはサーバーから見ると「自分のディスク」に見え、サーバー側でファイルシステムを作る。ファイルストレージは相手がファイルシステムを持っていて、サーバーはフォルダを借りる。SANでは同じLUNを複数台から同時に書くとデータが壊れるため、クラスタ用のファイルシステムやクラスタソフトで制御する。");
  const st3 = [
    { t: "DAS", s: "Direct Attached Storage", d: ["サーバーに直接つなぐ（内蔵・SASケーブル）", "単位：**ブロック**", "◎ 速く安い　△ 他のサーバーと共有できない"], c: "accent3", ic: "FaHardDrive" },
    { t: "NAS", s: "Network Attached Storage", d: ["LAN経由でフォルダを共有", "単位：**ファイル**", "プロトコル：**NFS**（2049）/ **SMB**（445）", "◎ 共有が簡単　△ 大量の小さなI/Oは苦手"], c: "accent2", ic: "FaFolderOpen" },
    { t: "SAN", s: "Storage Area Network", d: ["専用ネットワークでディスク（LUN）を渡す", "単位：**ブロック**", "**FC**（HBA＋FCスイッチ）/ **iSCSI**（IP網）", "◎ 速く複数台で使える　△ 高価で設計が難しい"], c: "accent1", ic: "FaNetworkWired" },
  ];
  await D.cards(s, st3.map((x) => ({ icon: x.ic, title: `${x.t}（${x.s}）`, body: x.d, color: x.c })), { x: 0.6, y: 1.85, w: 12.13, h: 3.4, cols: 3, size: 13, titleSize: 14, gapP: 5 });
  await D.callout(s, "**マルチパス**：SANではHBAとスイッチを2系統にし、1本切れても通信を続ける。Linuxでは `multipath -ll` で経路を確認", { x: 0.6, y: 5.45, w: 6.0, h: 1.4, kind: "point", size: 13 });
  D.code(s, "# NFS をマウント（NAS の共有フォルダを借りる）\nmount -t nfs nas01:/export/share /mnt/share\n# iSCSI のターゲットを探してログイン\niscsiadm -m discovery -t st -p 192.168.30.10\niscsiadm -m node --login", { x: 6.85, y: 5.45, w: 5.88, h: 1.4, size: 11 });

  s = D.slide("バックアップの基本", "決めるのは **何を・いつ・どこへ・何世代・どれだけで戻すか**。戻せることを確認して初めてバックアップ",
    "RPO（目標復旧時点）は「どの時点のデータまで戻せればよいか」、RTO（目標復旧時間）は「どれだけの時間で復旧するか」。毎日0時のバックアップならRPOは最大24時間分のデータ損失になる。ランサムウェア対策として、ネットワークから切り離した保管や書き換え不可（イミュータブル）の保管先も検討する。");
  // 週の図
  const days = ["日", "月", "火", "水", "木", "金", "土"];
  D.text(s, "方式の違い（日曜にフル）", { x: 0.6, y: 1.85, w: 6, h: 0.35, size: 15, bold: true, margin: 0 });
  const rowsB = [["フル", [7, 7, 7, 7, 7, 7, 7], "accent3"], ["差分", [7, 1, 2, 3, 4, 5, 6], "accent2"], ["増分", [7, 1, 1, 1, 1, 1, 1], "accent1"]];
  days.forEach((d, i) => D.text(s, d, { x: 1.6 + i * 0.72, y: 2.25, w: 0.6, h: 0.3, size: 12, bold: true, align: "center", margin: 0 }));
  rowsB.forEach(([t, vals, c], r) => {
    const y = 2.55 + r * 0.62;
    D.text(s, t, { x: 0.6, y, w: 0.9, h: 0.5, size: 14, bold: true, valign: "middle", margin: 0 });
    vals.forEach((v, i) => { const hh = 0.07 * v; D.rect(s, 1.65 + i * 0.72, y + 0.5 - hh, 0.5, hh, { fill: i === 0 ? "accent3" : c }); });
  });
  D.table(s, [
    ["方式", "取るもの", "戻すとき"],
    ["フル", "毎回すべて", "1回分で戻せる（時間・容量大）"],
    ["差分", "前回のフル以降の変更", "フル＋最新の差分"],
    ["増分", "前回の取得以降の変更", "フル＋全増分（取得は最速）"],
  ], { x: 0.6, y: 4.55, w: 6.3, colW: [0.9, 2.5, 2.9], size: 13, rowH: 0.48, boldFirst: true });
  await D.cards(s, [
    { title: "RPO と RTO", body: ["**RPO**：どの時点まで戻せればよいか（失ってよいデータの量）", "**RTO**：何時間で戻せばよいか"], color: "accent1" },
    { title: "3-2-1 ルール", body: ["**3**つのコピー、**2**種類の媒体、**1**つは別の場所", "ランサムウェア対策にオフライン・書換不可の保管も"], color: "accent2" },
    { title: "何を取るか", body: ["OSごと（イメージ）、ファイル、DB（整合性に注意）", "道具：rsync・tar、Veeam、Arcserve、Windows Server バックアップ"], color: "accent5" },
  ], { x: 7.2, y: 1.85, w: 5.53, h: 5.0, cols: 1, size: 13, titleSize: 15, gapY: 0.15 });

  // ========== C ==========
  D.section("C", "データベース", "業務システムの心臓部。DBサーバーの「中で何が起きているか」を知ると、設計とトラブル対応が変わる");

  s = D.slide("データベースとは：RDBMS と NoSQL", "表（テーブル）でデータを持ち、**SQL**で操作するのが RDBMS。業務システムの大半はこれ",
    "主キーは行を一意に識別する列、外部キーは別の表の主キーを参照する列。この関係（リレーション）で表どうしを結びつけるのがリレーショナルデータベースの名前の由来。");
  D.text(s, "customers（顧客）", { x: 0.6, y: 1.85, w: 3.5, h: 0.35, size: 14, bold: true, color: "accent1", margin: 0 });
  D.table(s, [["id 🔑", "name", "city"], ["1", "佐藤", "東京"], ["2", "鈴木", "大阪"], ["3", "高橋", "福岡"]], { x: 0.6, y: 2.25, w: 3.5, colW: [0.9, 1.3, 1.3], size: 13, rowH: 0.4, hdrFill: "accent1" });
  D.text(s, "orders（注文）", { x: 4.6, y: 1.85, w: 4, h: 0.35, size: 14, bold: true, color: "accent2", margin: 0 });
  D.table(s, [["id 🔑", "customer_id", "item", "price"], ["101", "1", "SSD", "12000"], ["102", "3", "メモリ", "8000"], ["103", "1", "NIC", "15000"]], { x: 4.6, y: 2.25, w: 4.4, colW: [0.8, 1.4, 1.1, 1.1], size: 13, rowH: 0.4, hdrFill: "accent2" });
  D.line(s, 5.95, 4.0, 1.0, 4.0, { color: "accent4", width: 1.5, arrow: false });
  D.line(s, 5.95, 3.9, 5.95, 4.0, { color: "accent4", width: 1.5, arrow: false });
  D.line(s, 1.0, 4.0, 1.0, 3.9, { color: "accent4", width: 1.5 });
  D.text(s, "外部キー customer_id が顧客の id を指す（リレーション）", { x: 1.2, y: 4.05, w: 7.5, h: 0.35, size: 13, bold: true, color: "accent4", margin: 0 });
  D.table(s, [
    ["", "RDBMS（リレーショナル）", "NoSQL"],
    ["データの形", "表（行と列）。形を先に決める", "キー・値、ドキュメント（JSON）など柔軟"],
    ["強み", "整合性・複雑な検索・集計", "大量アクセス・水平分散・高速"],
    ["製品", "MySQL・MariaDB・PostgreSQL・Oracle・SQL Server", "Redis（KVS）、MongoDB、DynamoDB"],
    ["向く用途", "受発注・会計・会員管理", "キャッシュ・セッション・ログ・IoT"],
  ], { x: 0.6, y: 4.55, w: 12.13, colW: [1.7, 5.4, 5.03], size: 13, rowH: 0.45, boldFirst: true });
  await D.cards(s, [
    { title: "用語", body: ["**テーブル**：表", "**行（レコード）**：1件", "**列（カラム）**：項目", "**主キー**：行を特定する列"], color: "accent1" },
  ], { x: 9.3, y: 1.85, w: 3.43, h: 2.55, cols: 1, size: 13, titleSize: 15 });

  s = D.slide("SQL の基本", "SQLは**定義（DDL）・操作（DML）・権限（DCL）**の3種類。インフラ担当も最低限は読み書きできると強い");
  D.code(s, "-- DDL：入れ物を作る\nCREATE DATABASE shop;\nUSE shop;\nCREATE TABLE customers (\n  id   INT PRIMARY KEY AUTO_INCREMENT,\n  name VARCHAR(50) NOT NULL,\n  city VARCHAR(20)\n);\n\n-- DML：データを出し入れする\nINSERT INTO customers (name, city) VALUES ('佐藤', '東京');\nSELECT name, city FROM customers WHERE city = '東京';\nUPDATE customers SET city = '横浜' WHERE id = 1;\nDELETE FROM customers WHERE id = 1;", { x: 0.6, y: 1.85, w: 6.9, h: 5.0, size: 13, title: "MariaDB / MySQL の例" });
  D.table(s, [
    ["種類", "命令", "意味"],
    ["DDL", "CREATE・ALTER・DROP", "作る・変える・消す"],
    ["DML", "SELECT", "検索"],
    ["", "INSERT・UPDATE・DELETE", "追加・更新・削除"],
    ["DCL", "GRANT・REVOKE", "権限の付与・取消"],
    ["TCL", "BEGIN・COMMIT・ROLLBACK", "開始・確定・取消"],
  ], { x: 7.75, y: 1.85, w: 4.98, colW: [0.75, 2.53, 1.7], size: 12, rowH: 0.5, boldFirst: true });
  await D.callout(s, "**WHERE を付け忘れた UPDATE / DELETE は全行が対象**になる。本番では BEGIN してから実行し、結果を確認して COMMIT", { x: 7.75, y: 5.15, w: 4.98, h: 1.7, kind: "warn", size: 13 });

  s = D.slide("トランザクションと ACID", "「お金を移す」途中で止まっても、**半端な状態を残さない**。これがDBが信頼される理由",
    "分離性（Isolation）の強さは分離レベルで調整でき、強くするほど安全だが同時に処理できる量は減る。DBは行やテーブルにロックをかけて同時更新を制御しており、ロック待ちが長引くと処理が詰まる原因になる。");
  D.code(s, "BEGIN;\nUPDATE accounts SET balance = balance - 10000 WHERE id = 'A';\nUPDATE accounts SET balance = balance + 10000 WHERE id = 'B';\nCOMMIT;   -- 両方そろって初めて確定\n-- 途中でエラー → ROLLBACK で両方なかったことに", { x: 0.6, y: 1.85, w: 12.13, h: 1.75, size: 13, title: "AさんからBさんへ1万円を送る" });
  await D.cards(s, [
    { icon: "FaCubesStacked", title: "Atomicity 原子性", body: "全部成功するか、全部なかったことになるか。片方だけの更新は残らない", color: "accent1" },
    { icon: "FaScaleBalanced", title: "Consistency 一貫性", body: "残高がマイナスにならない、などのルールが常に守られる", color: "accent2" },
    { icon: "FaPeopleArrows", title: "Isolation 分離性", body: "同時に動く処理どうしが、互いの途中の状態を見ない（ロックで制御）", color: "accent5" },
    { icon: "FaHardDrive", title: "Durability 永続性", body: "COMMITした結果は、直後に停電しても消えない（ログに先に書く）", color: "accent4" },
  ], { x: 0.6, y: 3.85, w: 12.13, h: 3.0, cols: 4, size: 13, titleSize: 15 });

  s = D.slide("DBサーバーの内部構造", "DBは**メモリ（バッファ）で処理し、ログを先に書き、データは後でまとめて書く**。だからメモリとログの速さが効く",
    "更新はまずメモリ上のデータを書き換え、同時にREDOログ（WAL）へ順番に追記する。COMMIT時点で保証されるのはログへの書き込みで、データファイルへの反映はチェックポイントでまとめて行われる。障害後の起動時にはログから再実行して整合性を戻す（クラッシュリカバリ）。");
  D.box(s, 0.6, 2.6, 1.6, 1.4, "AP\nサーバー", { fill: "accent5", color: "bg1", bold: true, size: 14 });
  D.line(s, 2.25, 3.3, 3.0, 3.3, { width: 2 });
  D.text(s, "SQL\n:3306", { x: 2.2, y: 2.7, w: 0.85, h: 0.6, size: 11, bold: true, align: "center", margin: 0 });
  D.rect(s, 3.05, 1.85, 6.1, 3.55, { fill: "bg2", round: true });
  D.text(s, "DBサーバー（mariadbd）", { x: 3.25, y: 1.92, w: 4, h: 0.35, size: 13, bold: true, margin: 0 });
  D.box(s, 3.25, 2.4, 1.6, 0.85, "① 受付\n接続・認証", { fill: "accent3", color: "bg1", bold: true, size: 12 });
  D.box(s, 3.25, 3.4, 1.6, 0.85, "② 解析・\n実行計画", { fill: "accent3", color: "bg1", bold: true, size: 12 });
  D.box(s, 5.15, 2.4, 3.8, 1.85, "③ バッファプール（メモリ）\nよく使うデータを置く。\nここで読み書きする", { fill: "accent1", color: "bg1", bold: true, size: 13 });
  D.text(s, "メモリ", { x: 5.15, y: 4.35, w: 3.8, h: 0.3, size: 12, bold: true, color: "accent1", align: "center", margin: 0 });
  D.line(s, 5.6, 4.3, 5.6, 5.75, { color: "accent4", width: 2 });
  D.line(s, 8.0, 4.3, 8.0, 5.75, { color: "accent2", width: 2, dash: "dash" });
  D.box(s, 4.45, 5.8, 2.3, 1.05, "④ REDOログ / WAL\nCOMMIT時に順番に追記", { fill: "accent4", color: "bg1", bold: true, size: 12 });
  D.box(s, 6.85, 5.8, 2.3, 1.05, "⑤ データファイル\n後でまとめて書く", { fill: "accent2", color: "bg1", bold: true, size: 12 });
  D.text(s, "ディスク", { x: 3.05, y: 6.15, w: 1.3, h: 0.35, size: 12, bold: true, color: "accent3", margin: 0 });
  await D.cards(s, [
    { title: "メモリが効く理由", body: "バッファにあるデータはディスクを読まずに返せる。MariaDBは `innodb_buffer_pool_size` で大きさを決める", color: "accent1" },
    { title: "ログが効く理由", body: "COMMITのたびにログを書く。ログを速いディスク（または別ディスク）に置くと更新が速くなる", color: "accent4" },
    { title: "落ちても戻る理由", body: "再起動時にログを読み直して途中の処理を復元（クラッシュリカバリ）", color: "accent2" },
  ], { x: 9.45, y: 1.85, w: 3.28, h: 5.0, cols: 1, size: 12, titleSize: 14, gapY: 0.15 });

  s = D.slide("DBのファイルはどこにある？", "製品ごとに置き場所が決まっている。**データ領域は別のディスク（LV）に分ける**のが定石",
    "MariaDBの場合、/var/lib/mysql 配下にデータベースごとのディレクトリができ、InnoDBのテーブルは .ibd ファイルとして保存される。ログはREDOログ（ib_logfile0）やバイナリログ（レプリケーションやポイントインタイムリカバリ用）がある。動いているDBのファイルを直接コピーしてもバックアップにはならない。");
  D.table(s, [
    ["項目", "MariaDB / MySQL（Rocky）", "PostgreSQL（Rocky）", "SQL Server（Windows）"],
    ["サービス名", "mariadb", "postgresql", "MSSQLSERVER"],
    ["設定ファイル", "/etc/my.cnf、/etc/my.cnf.d/", "/var/lib/pgsql/data/postgresql.conf", "SQL Server 構成マネージャー"],
    ["接続の許可", "ユーザー＠ホスト単位（GRANT）", "pg_hba.conf", "ログイン・Windows認証"],
    ["データ", "/var/lib/mysql/（DB名/表.ibd）", "/var/lib/pgsql/data/base/", "…\\MSSQL\\DATA\\（.mdf）"],
    ["トランザクションログ", "ib_logfile0（REDO）", "pg_wal/", ".ldf"],
    ["エラーログ", "/var/log/mariadb/mariadb.log", "/var/lib/pgsql/data/log/", "…\\MSSQL\\Log\\ERRORLOG"],
    ["ポート", "3306", "5432", "1433"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.2, 3.4, 3.4, 3.13], size: 13, rowH: 0.5, boldFirst: true });
  await D.callout(s, "設計のコツ：**データ（/var/lib/mysql）とログを別のLV・ディスクに**分けると、容量管理と性能の両方に効く", { x: 0.6, y: 6.05, w: 12.13, h: 0.8, kind: "point", size: 14 });

  s = D.slide("DBのユーザーと接続のしくみ", "DBのユーザーは**OSのユーザーとは別物**。「誰が・どこから・何をできるか」を最小限に絞る",
    "MariaDBでは 'app'@'192.168.10.%' のように、ユーザー名と接続元ホストの組で1つのアカウントになる。同じ app でも接続元が違うと別アカウント扱い。bind-address を 127.0.0.1 のままにしていると、他のサーバーからは接続できない。");
  D.box(s, 0.6, 2.2, 2.0, 1.2, "ap01\n192.168.10.21", { fill: "accent5", color: "bg1", bold: true, size: 13 });
  D.box(s, 0.6, 3.9, 2.0, 1.2, "他のサーバー\n192.168.50.9", { fill: "bg2", line: "accent3", bold: true, size: 13 });
  D.line(s, 2.65, 2.8, 5.4, 3.3, { color: "accent2", width: 2.5 });
  D.line(s, 2.65, 4.5, 4.4, 4.1, { color: "accent4", width: 2.5 });
  D.text(s, "✕", { x: 4.35, y: 3.8, w: 0.5, h: 0.5, size: 22, bold: true, color: "accent4", margin: 0 });
  D.rect(s, 5.4, 1.85, 2.6, 3.4, { fill: "bg2", round: true });
  D.text(s, "db01", { x: 5.4, y: 1.95, w: 2.6, h: 0.35, size: 14, bold: true, align: "center", margin: 0 });
  ["① firewalld\n3306を許可？", "② bind-address\n外から受ける？", "③ GRANT\n'app'@'192.168.10.%'"].forEach((t, i) => D.box(s, 5.55, 2.4 + i * 0.92, 2.3, 0.8, t, { fill: ["accent1", "accent2", "accent5"][i], color: "bg1", bold: true, size: 11 }));
  D.text(s, "3つの関門をすべて通ると接続できる", { x: 0.6, y: 5.45, w: 7.4, h: 0.4, size: 14, bold: true, color: "accent1", margin: 0 });
  D.code(s, "CREATE USER 'app'@'192.168.10.%' IDENTIFIED BY '********';\nGRANT SELECT, INSERT, UPDATE, DELETE ON shop.* TO 'app'@'192.168.10.%';\nSHOW GRANTS FOR 'app'@'192.168.10.%';", { x: 0.6, y: 5.9, w: 7.4, h: 0.95, size: 11 });
  await D.cards(s, [
    { title: "最小権限", body: "アプリ用ユーザーに DROP や GRANT は不要。表の読み書きだけを渡す", color: "accent1" },
    { title: "root はローカルだけ", body: "管理者ユーザーはサーバー内からのみ。リモートからの root ログインは禁止", color: "accent4" },
    { title: "接続元を絞る", body: "FWで AP の網だけ許可＋DBユーザーのホスト指定。二重に守る", color: "accent2" },
  ], { x: 8.3, y: 1.85, w: 4.43, h: 5.0, cols: 1, size: 13, titleSize: 15, gapY: 0.15 });

  s = D.slide("DBのバックアップ", "**動いているDBのファイルを単純コピーしない**。DBの道具を使って整合性のとれた状態で取る",
    "論理バックアップはSQL文として書き出すので、別バージョンや別サーバーへの移行にも使えるが、大きなDBでは戻すのに時間がかかる。物理バックアップはファイルを丸ごと扱うので速い。バイナリログやWALを保管しておけば、フルバックアップの時点から任意の時刻まで戻すポイントインタイムリカバリができる。");
  await D.cards(s, [
    { icon: "FaFileLines", title: "論理バックアップ", body: ["SQL文やデータとして書き出す", "例：`mysqldump`、`mariadb-dump`、`pg_dump`", "◎ 移行に使える・一部だけ戻せる", "△ 大きなDBは戻すのが遅い"], color: "accent1" },
    { icon: "FaCopy", title: "物理バックアップ", body: ["データファイルを整合性を保って複製", "例：`mariabackup`、`pg_basebackup`", "◎ 大きなDBでも速い", "△ 同じ製品・バージョンが前提"], color: "accent2" },
    { icon: "FaClockRotateLeft", title: "ポイントインタイムリカバリ", body: ["フル＋バイナリログ / WAL で任意時刻へ", "「誤削除の直前」に戻せる", "ログの保管期間と容量を設計する"], color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.0, cols: 3, size: 13, titleSize: 15, gapP: 5 });
  D.code(s, "# 論理バックアップ（トランザクションの一貫性を保って取得）\nmysqldump --single-transaction --routines -u root -p shop > /backup/shop_$(date +%Y%m%d).sql\n# 戻す\nmysql -u root -p shop < /backup/shop_20261122.sql", { x: 0.6, y: 5.05, w: 12.13, h: 1.8, size: 13, title: "MariaDB の例" });

  s = D.slide("DBの冗長化", "DBはデータを持つため冗長化が難しい。**レプリケーション**と**クラスタ**を使い分ける",
    "非同期レプリケーションでは主が書き込み完了を返した後に従へ送るため、主が壊れた瞬間のデータが少し失われることがある。同期（準同期）にすると失われにくいが、書き込みが遅くなる。切り替えの自動化にはクラスタソフトや専用の仕組みを使う。");
  D.text(s, "レプリケーション（複製）", { x: 0.6, y: 1.85, w: 6, h: 0.4, size: 17, bold: true, color: "accent1", margin: 0 });
  D.box(s, 0.8, 2.45, 2.2, 1.1, "db01\nプライマリ（書込）", { fill: "accent1", color: "bg1", bold: true, size: 13 });
  D.box(s, 4.1, 2.45, 2.2, 1.1, "db02\nレプリカ（読取）", { fill: "bg2", line: "accent1", color: "accent1", bold: true, size: 13 });
  D.line(s, 3.05, 3.0, 4.05, 3.0, { color: "accent1", width: 2.5 });
  D.text(s, "変更を送る", { x: 2.95, y: 2.6, w: 1.2, h: 0.3, size: 11, bold: true, align: "center", margin: 0 });
  D.text(s, ["主の変更（バイナリログ / WAL）を従へ送り続ける", "読み取りを従に分散できる", "**非同期**：速いが主の故障時に直前のデータを失うことがある", "**同期・準同期**：失いにくいが書き込みが遅くなる"], { x: 0.6, y: 3.8, w: 5.9, h: 2.1, size: 13, margin: 0, gap: 6 });
  D.text(s, "クラスタ（切り替え）", { x: 6.85, y: 1.85, w: 5.88, h: 0.4, size: 17, bold: true, color: "accent2", margin: 0 });
  D.box(s, 7.0, 2.45, 2.0, 1.1, "node1\n稼働", { fill: "accent2", color: "bg1", bold: true, size: 13 });
  D.box(s, 10.5, 2.45, 2.0, 1.1, "node2\n待機", { fill: "bg2", line: "accent2", color: "accent2", bold: true, size: 13 });
  D.box(s, 8.4, 3.75, 2.5, 0.6, "共有ディスク / ミラー", { fill: "accent3", color: "bg1", bold: true, size: 12 });
  D.line(s, 8.0, 3.55, 9.0, 3.75, { color: "accent3", width: 1.5 }); D.line(s, 11.5, 3.55, 10.4, 3.75, { color: "accent3", width: 1.5, dash: "dash" });
  D.text(s, ["稼働系が壊れたら待機系がDBを起動しVIPを引き継ぐ", "例：Pacemaker＋DRBD、WSFC＋SQL Server（FCI）", "SQL Server Always On 可用性グループ、MySQL InnoDB Cluster のように**複製と切り替えを組み合わせた製品**もある"], { x: 6.85, y: 4.55, w: 5.88, h: 1.5, size: 13, margin: 0, gap: 6 });
  await D.callout(s, "使い分け：読み取りの分散や遠隔地への退避（DR）なら **レプリケーション**、自動で切り替えて止めないなら **クラスタ**。実際は組み合わせて使うことが多い", { x: 0.6, y: 6.05, w: 12.13, h: 0.8, kind: "point", size: 13 });

  s = D.slide("まとめ", "次の **物理編③** では、これらを実際に「設計して・作って・確かめる」手順に落とし込む");
  await D.cards(s, [
    { icon: "FaPowerOff", title: "起動はリレー", body: "POST→RAID→GRUB→カーネル→systemd。止まった段で原因を絞る", color: "accent1" },
    { icon: "FaFolderTree", title: "設定は /etc、データは /var", body: "FHSの地図を持つ。ログは時刻をそろえて読む", color: "accent2" },
    { icon: "FaUserShield", title: "権限は3層", body: "rwx（所有者・グループ・その他）＋SELinux＋firewalld", color: "accent5" },
    { icon: "FaLayerGroup", title: "ストレージは6段", body: "ディスク→RAID→OSのディスク→パーティション→LVM→FS＋マウント", color: "accent4" },
    { icon: "FaBoxArchive", title: "RAIDとバックアップは別物", body: "RAIDは止めないため、バックアップは戻すため。RPO/RTOで決める", color: "accent1" },
    { icon: "FaDatabase", title: "DBはメモリとログ", body: "バッファで処理しログを先に書く。データとログは別領域、整合性のある方法で取得", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 5.0, cols: 3, size: 13, titleSize: 15 });
};
