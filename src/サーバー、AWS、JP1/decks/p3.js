// 物理サーバー編 ③ 作り方（設計・構築・テスト）
const { seriesMap } = require("./common");

module.exports = async (D) => {
  let s;
  D.titleSlide({
    series: "物理サーバー編 ③",
    title: "サーバーの作り方",
    subtitle: "設計・構築・テスト ── 要件を決めて設計書に落とし、ラッキングからOS・ミドルウェア構築、テスト、引き渡しまで",
  });

  s = D.slide("このシリーズの全体像", "①②で学んだ知識を、**実際の案件の進め方**に沿って並べ直す。演習環境で同じ手順を試せる");
  await seriesMap(D, s, "p3");

  s = D.slide("サーバー構築の全体の流れ", "**決める → 書く → 作る → 確かめる → 渡す**。どの工程にも次へ渡す成果物がある",
    "現場では、構築作業そのものより「何を作るかを決めて書面にする」工程のほうが時間がかかることが多い。設計書とパラメータシートが正しければ、構築は手順書どおりに進めるだけになり、誰が作業しても同じものができる。");
  await D.flow(s, [
    { t: "要件定義", d: "何を・どの水準で\n▶ 要件定義書", icon: "FaClipboardList" },
    { t: "基本設計", d: "構成・方式・方針\n▶ 基本設計書・構成図", icon: "FaPenRuler" },
    { t: "詳細設計", d: "すべての設定値\n▶ パラメータシート", icon: "FaTableList" },
    { t: "調達・搬入", d: "機器の発注・納品\n▶ 搬入計画", icon: "FaTruck" },
    { t: "構築", d: "物理→OS→ミドル\n▶ 手順書・作業記録", icon: "FaHammer" },
    { t: "テスト", d: "設定値・機能・障害\n▶ テスト結果", icon: "FaVial" },
    { t: "運用移行", d: "引き継ぎ・本番開始\n▶ 運用手順書", icon: "FaHandshake" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.6, size: 13, gap: 0.22, titleH: 0.45 });
  D.rect(s, 0.6, 4.7, 12.13, 2.15, { fill: "bg2", round: true });
  D.text(s, "この資料の構成", { x: 0.8, y: 4.8, w: 4, h: 0.35, size: 15, bold: true, margin: 0 });
  const secs = [["1", "要件定義と設計", "要件・サイジング・構成図・IP設計・パラメータシート", "accent1"], ["2", "物理作業", "搬入・ラッキング・配線・BMC・BIOS・RAID", "accent2"], ["3", "OS構築", "インストール・初期設定・LVM", "accent5"], ["4", "ミドルウェア", "Web・DB・3層接続・Windows・冗長化・監視", "accent4"], ["5", "テストと引き渡し", "テスト仕様・切り分け・運用移行", "accent3"]];
  secs.forEach(([n, t, d, c], i) => {
    const x = 0.8 + i * 2.38;
    D.chip(s, x, 5.25, 0.42, 0.42, n, c, { size: 14 });
    D.text(s, t, { x: x + 0.5, y: 5.25, w: 1.8, h: 0.42, size: 14, bold: true, valign: "middle", margin: 0 });
    D.text(s, d, { x, y: 5.78, w: 2.2, h: 0.95, size: 12, margin: 0 });
  });

  // ========== 1 ==========
  D.section("1", "要件定義と設計", "「なんとなく速いサーバー」は作れない。数字と言葉で決めて、設計書とパラメータシートに落とす");

  s = D.slide("要件定義で決めること", "**機能要件**（何ができるか）と**非機能要件**（どれだけちゃんと動くか）。インフラ担当の主戦場は後者",
    "非機能要件の整理には、IPA（情報処理推進機構）が公開している「非機能要求グレード」がよく使われる。6つの大項目ごとに、レベル（どこまでやるか）を顧客と合意していく。決めずに進めると、後から「止まらないと思っていた」「バックアップは取っていると思っていた」という食い違いが起きる。");
  D.rect(s, 0.6, 1.85, 3.6, 5.0, { fill: "accent1", fillT: 88, round: true });
  D.text(s, "機能要件", { x: 0.8, y: 1.95, w: 3.2, h: 0.45, size: 18, bold: true, color: "accent1", margin: 0 });
  D.text(s, ["Webで商品を表示し注文を受ける", "会員がログインできる", "注文データをDBに保存する", "社員がファイルを共有できる", "# ", "# 業務の担当者と一緒に決める。インフラ側は「それを動かす仕組み」を考える"], { x: 0.8, y: 2.5, w: 3.25, h: 4.2, size: 14, margin: 0, gap: 6 });
  await D.cards(s, [
    { icon: "FaArrowsRotate", title: "可用性", body: "稼働率・停止してよい時間・冗長化・バックアップとRPO/RTO", color: "accent1" },
    { icon: "FaGaugeHigh", title: "性能・拡張性", body: "同時アクセス数・応答時間・データ量の増え方・将来の増設", color: "accent2" },
    { icon: "FaScrewdriverWrench", title: "運用・保守性", body: "運用時間・監視・ログ保管期間・パッチ適用・保守契約", color: "accent5" },
    { icon: "FaRightLeft", title: "移行性", body: "旧システムからのデータ移行・切替方法・停止できる時間", color: "accent4" },
    { icon: "FaShieldHalved", title: "セキュリティ", body: "アクセス制御・暗号化・ログ監査・脆弱性対策", color: "accent1" },
    { icon: "FaLeaf", title: "システム環境", body: "設置場所・電源容量・重量・騒音・法令や規格", color: "accent2" },
  ], { x: 4.45, y: 1.85, w: 8.28, h: 5.0, cols: 3, size: 13, titleSize: 15, iconSize: 0.42 });

  s = D.slide("サイジング：必要なスペックを見積もる", "根拠のある数字で決める。**ピーク時の使用量に余裕を足し、何年使うか**を掛ける",
    "CPUやメモリはピーク時の使用率がおおむね70%程度に収まるように見積もるのが一つの目安。ディスクは「今のデータ量 × 年間増加率 × 利用年数」に、ログ・一時領域・余裕を加える。既存システムがあれば、その実績値（sar や監視の記録）から見積もるのが一番確実。");
  await D.cards(s, [
    { icon: "FaMicrochip", title: "CPU", body: ["ピーク時の使用率が **70%以下** になるコア数", "既存の実績値（sar・監視グラフ）から算出", "ライセンス課金も考慮"], color: "accent1" },
    { icon: "FaMemory", title: "メモリ", body: ["OS（2〜4GB）＋ミドル＋DBキャッシュ", "＋余裕 3割", "スワップが起きない量"], color: "accent2" },
    { icon: "FaHardDrive", title: "ディスク", body: ["データ量 × 増加率 × 年数", "＋ログ・一時領域・余裕", "RAIDで減る容量も計算"], color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 5.4, h: 5.0, cols: 1, layout: "row", iconSize: 0.42, size: 13, titleSize: 15, gapY: 0.18 });
  D.rect(s, 6.3, 1.85, 6.43, 5.0, { fill: "bg2", round: true });
  D.text(s, "例：DBサーバーのデータ領域", { x: 6.5, y: 1.95, w: 6, h: 0.4, size: 16, bold: true, margin: 0 });
  const calc = [
    ["現在のデータ量", "200GB"],
    ["年30%増 × 5年", "200 × 1.3⁵ ≒ 743GB"],
    ["ログ・一時領域 ＋20%", "743 × 1.2 ≒ 892GB"],
    ["空き容量 3割を確保", "892 ÷ 0.7 ≒ 1.27TB"],
  ];
  calc.forEach(([a, b], i) => {
    const y = 2.5 + i * 0.75;
    D.text(s, a, { x: 6.5, y, w: 2.7, h: 0.6, size: 14, bold: true, valign: "middle", margin: 0 });
    D.box(s, 9.25, y, 3.3, 0.6, b, { fill: "bg1", line: "accent1", size: 15, bold: true, color: "accent1" });
  });
  D.text(s, "▶ RAID5（1.92TB × 3本）＝ 3.84TB で十分。\n　 将来の増設はLVMで対応", { x: 6.5, y: 5.6, w: 6.0, h: 0.9, size: 15, bold: true, color: "accent2", margin: 0 });

  s = D.slide("基本設計で決めること", "「どう作るか」の方針を決める。ここで決めた方針が、詳細設計の**すべての設定値の理由**になる");
  D.table(s, [
    ["分類", "決めること", "例"],
    ["システム構成", "台数・役割・冗長化の方式", "Web 2台（負荷分散）、DB 2台（Active-Standby）"],
    ["ハードウェア", "機種・CPU・メモリ・ディスク・RAID", "2Uサーバー、OSはRAID1、データはRAID5＋ホットスペア"],
    ["OS", "種類・版・インストール方式・パーティション", "Rocky Linux 9 最小インストール、/var を分離"],
    ["ネットワーク", "VLAN・IPアドレス・冗長化・FWルール", "サービス／DB／管理の3VLAN、NICはボンディング"],
    ["ミドルウェア", "製品・版・基本設定", "Apache 2.4、MariaDB 10.5"],
    ["セキュリティ", "アカウント・認証・SELinux・FW", "root直接ログイン禁止、鍵認証、Enforcing"],
    ["運用", "監視・ログ・バックアップ・時刻同期", "Zabbix監視、ログ集約、毎日フル＋7世代"],
    ["命名規則", "ホスト名・ユーザー名・ファイル名", "拠点-役割連番（tky-web01）"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.0, 4.3, 5.83], size: 14, rowH: 0.53, boldFirst: true });

  s = D.slide("構成図の例", "1枚で**機器・ネットワーク・役割・冗長化**が分かるように描く。基本設計書の中心になる図",
    "構成図には物理構成図（ラックや配線）と論理構成図（VLANやIPアドレス、通信の流れ）がある。この図は論理構成図の例。BMCやバックアップの通信は業務の通信とは別のネットワークに分けている。");
  D.box(s, 0.6, 1.9, 1.5, 0.7, "インターネット", { fill: "accent3", color: "bg1", bold: true, size: 12 });
  D.line(s, 2.15, 2.25, 2.55, 2.25, { width: 2 });
  D.box(s, 2.6, 1.9, 1.5, 0.7, "FW × 2", { fill: "accent4", color: "bg1", bold: true, size: 13 });
  D.line(s, 3.35, 2.6, 3.35, 3.0, { width: 2 });
  D.box(s, 2.6, 3.05, 1.5, 0.7, "L2SW × 2\n（スタック）", { fill: "accent2", color: "bg1", bold: true, size: 12 });
  const zones = [
    { y: 1.85, t: "VLAN10 サービス  192.168.10.0/24", c: "accent1", hosts: [["VIP .10", "accent6"], ["web01 .11", "accent1"], ["web02 .12", "accent1"]] },
    { y: 3.1, t: "VLAN20 DB  192.168.20.0/24", c: "accent2", hosts: [["VIP .30", "accent6"], ["db01 .31", "accent2"], ["db02 .32", "accent2"]] },
    { y: 4.35, t: "VLAN99 管理（BMC・運用）  192.168.99.0/24", c: "accent5", hosts: [["各BMC .11〜", "accent5"], ["監視 .50", "accent5"], ["踏み台 .60", "accent5"]] },
    { y: 5.6, t: "VLAN100 バックアップ  192.168.100.0/24", c: "accent3", hosts: [["bk01 .10", "accent3"], ["各サーバー", "accent3"]] },
  ];
  zones.forEach((z) => {
    D.rect(s, 4.7, z.y, 8.03, 1.08, { fill: z.c, fillT: 90, round: true, line: z.c, lineW: 0.75 });
    D.text(s, z.t, { x: 4.85, y: z.y + 0.05, w: 7.5, h: 0.35, size: 13, bold: true, color: z.c, margin: 0 });
    z.hosts.forEach(([h, c], i) => D.box(s, 4.9 + i * 2.15, z.y + 0.45, 1.95, 0.5, h, { fill: c, color: c === "accent6" ? "text1" : "bg1", bold: true, size: 12 }));
    D.line(s, 4.15, 3.4, 4.7, z.y + 0.57, { color: "accent3", width: 1.2 });
  });
  await D.callout(s, "**書いておくこと**：機器名・IP・VLAN・冗長の組・通信の向き。図とパラメータシートの値は必ず一致させる", { x: 0.6, y: 4.1, w: 3.35, h: 2.55, kind: "point", size: 13 });

  s = D.slide("IPアドレス・VLAN・命名規則の設計", "アドレスと名前は**後から変えにくい**。ルールを先に決め、表で管理する");
  D.table(s, [
    ["VLAN", "用途", "サブネット", "ゲートウェイ"],
    ["10", "サービス（Web）", "192.168.10.0/24", "192.168.10.1"],
    ["20", "DB", "192.168.20.0/24", "192.168.20.1"],
    ["99", "管理（BMC・監視）", "192.168.99.0/24", "192.168.99.1"],
    ["100", "バックアップ", "192.168.100.0/24", "なし"],
  ], { x: 0.6, y: 1.85, w: 7.0, colW: [0.9, 2.4, 2.0, 1.7], size: 13, rowH: 0.46 });
  D.table(s, [
    ["範囲（各VLAN共通）", "割り当て"],
    [".1", "ゲートウェイ"],
    [".10〜.19", "VIP（仮想IP）"],
    [".11〜.49", "サーバー（実IP）"],
    [".50〜.99", "監視・踏み台などの基盤"],
    [".200〜.254", "予約（作業用・将来用）"],
  ], { x: 7.9, y: 1.85, w: 4.83, colW: [2.1, 2.73], size: 13, rowH: 0.42 });
  D.text(s, "命名規則の例", { x: 0.6, y: 4.75, w: 4, h: 0.35, size: 15, bold: true, margin: 0 });
  const nm = [["tky", "拠点（東京）", "accent1"], ["-", "", "accent3"], ["web", "役割", "accent2"], ["01", "連番", "accent5"]];
  let nx = 0.6;
  nm.forEach(([t, l, c]) => { const w = t === "-" ? 0.4 : 1.2; D.box(s, nx, 5.15, w, 0.7, t, { fill: t === "-" ? "bg2" : c, color: t === "-" ? "text1" : "bg1", bold: true, size: 20 }); if (l) D.text(s, l, { x: nx, y: 5.9, w, h: 0.3, size: 12, align: "center", bold: true, margin: 0 }); nx += w + 0.08; });
  D.text(s, "役割の例：web / ap / db / dns / ntp / mon / bk / ad", { x: 0.6, y: 6.35, w: 6.5, h: 0.4, size: 13, margin: 0 });
  await D.callout(s, "IPは**台帳（IPアドレス管理表）**で一元管理し、使用前に `ping` と `arping` で重複がないことを確認する", { x: 5.4, y: 4.75, w: 7.33, h: 0.95, kind: "point", size: 13 });
  await D.callout(s, "ホスト名は小文字・英数字とハイフンのみ。役割が変わっても意味が通る名前にする", { x: 5.4, y: 5.85, w: 7.33, h: 0.95, kind: "info", size: 13 });

  s = D.slide("パラメータシート（詳細設計）の例", "構築に必要な**すべての設定値**を1か所に書く。構築の「正」はこの表で、手順書はそれを実現する手段",
    "パラメータシートがあれば、作業者は値を考えずに入力するだけになり、間違いも減る。テストではこの表と実機の設定を1項目ずつ突き合わせる。変更があれば必ずこの表を先に更新する（版管理）。");
  D.table(s, [
    ["項目", "設定値", "項目", "設定値"],
    ["ホスト名", "tky-web01", "OS", "Rocky Linux 9（最小インストール）"],
    ["筐体・CPU", "2Uラック／16コア × 1", "メモリ", "64GB（16GB × 4枚）"],
    ["RAID（OS）", "VD0：RAID1　SSD 480GB × 2", "RAID（データ）", "VD1：RAID5　SSD 1.92TB × 3＋HS 1"],
    ["パーティション", "/boot/efi 600M、/boot 1G", "LVM（rl）", "/ 50G、swap 8G、/var 100G"],
    ["NIC", "bond0（active-backup）ens1f0 / ens1f1", "IPアドレス", "192.168.10.11/24"],
    ["ゲートウェイ", "192.168.10.1", "DNS", "192.168.10.53、192.168.10.54"],
    ["NTP", "192.168.10.123", "タイムゾーン", "Asia/Tokyo"],
    ["BMC", "192.168.99.11/24（専用ポート）", "管理ユーザー", "admin（wheel）"],
    ["SELinux", "Enforcing", "firewalld", "public：ssh、http、https"],
    ["SSH", "root ログイン禁止・鍵認証", "ミドルウェア", "httpd 2.4（自動起動）"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [1.8, 4.2, 1.9, 4.23], size: 13, rowH: 0.44, firstColFill: "accent1", firstColT: 88 });

  // ========== 2 ==========
  D.section("2", "物理作業", "搬入・ラッキング・配線・BMC・BIOS・RAID。ここまでは「OSが無い状態」での作業");

  s = D.slide("搬入前の確認とラッキング", "物理作業は**事前確認が8割**。当日になって「電源が足りない」「レールが合わない」を防ぐ",
    "データセンターでは入館申請や作業申請が必要で、搬入経路（エレベーターのサイズ・床の耐荷重）も事前に確認する。サーバーは1台20〜30kgになることもあるため、ラックへの取り付けは2人以上で行う。");
  await D.cards(s, [
    { title: "事前に確認すること", body: ["入館・作業申請、搬入経路", "ラックの空き（U位置）と奥行き", "電源容量（W・A）と差込口の形状", "重量（ラックと床の耐荷重）", "ケーブルの長さと本数、ラベル"], color: "accent1" },
    { title: "ラッキングの作法", body: ["重い機器は**下**、スイッチは上が多い", "レールを先に取り付け、**2人以上**で載せる", "前面吸気・背面排気の向きをそろえる", "1U程度の空きと、ブランクパネルで風の回り込みを防ぐ"], color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 7.3, h: 5.0, cols: 1, size: 14, titleSize: 16, gapY: 0.25, gapP: 5 });
  // ラック図
  D.rect(s, 8.3, 1.85, 4.43, 5.0, { fill: "text2", round: true, radius: 0.04 });
  const rk = [["42  パッチパネル", "accent3", 0.32], ["41-40  L2SW × 2", "accent2", 0.48], ["39  （空き）", "bg2", 0.26], ["38-37  tky-web01", "accent1", 0.48], ["36-35  tky-web02", "accent1", 0.48], ["34  （空き）", "bg2", 0.26], ["33-32  tky-db01", "accent5", 0.48], ["31-30  tky-db02", "accent5", 0.48], ["…", "bg2", 0.26], ["2-1  UPS", "accent3", 0.48]];
  let ry = 1.97;
  rk.forEach(([t, c, h]) => { D.box(s, 8.45, ry, 4.13, h, t, { fill: c, color: c === "bg2" ? "accent3" : "bg1", bold: true, size: 12, radius: 0.02, align: "left", margin: [0, 0.1, 0, 0.15] }); ry += h + 0.06; });

  s = D.slide("配線と電源の冗長化", "**別のPDU・別のスイッチ**につなぐのが鉄則。同じところに挿したら冗長化の意味がない",
    "ケーブルの両端には接続先が分かるラベル（例：tky-web01 ens1f0 ⇔ SW1 Gi1/0/11）を貼る。配線表を作っておくと、障害時に現地作業者へ「どのケーブルを確認してほしいか」を正確に伝えられる。");
  D.rect(s, 2.6, 3.1, 4.4, 2.1, { fill: "bg2", line: "accent3", round: true });
  D.text(s, "tky-web01（背面）", { x: 2.6, y: 3.15, w: 4.4, h: 0.35, size: 14, bold: true, align: "center", margin: 0 });
  D.chip(s, 2.8, 3.6, 1.2, 0.5, "PSU1", "accent4", { size: 13 }); D.chip(s, 5.6, 3.6, 1.2, 0.5, "PSU2", "accent5", { size: 13 });
  D.chip(s, 2.8, 4.4, 1.2, 0.5, "ens1f0", "accent2", { size: 12 }); D.chip(s, 4.2, 4.4, 1.2, 0.5, "BMC", "accent1", { size: 13 }); D.chip(s, 5.6, 4.4, 1.2, 0.5, "ens1f1", "accent2", { size: 12 });
  D.box(s, 0.6, 1.9, 2.4, 0.8, "PDU-A（A系電源）", { fill: "accent4", color: "bg1", bold: true, size: 13 });
  D.box(s, 6.5, 1.9, 2.4, 0.8, "PDU-B（B系電源）", { fill: "accent5", color: "bg1", bold: true, size: 13 });
  D.line(s, 3.4, 3.6, 1.8, 2.7, { color: "accent4", width: 2.5 }); D.line(s, 6.2, 3.6, 7.7, 2.7, { color: "accent5", width: 2.5 });
  D.box(s, 0.6, 5.9, 2.4, 0.8, "SW1 Gi1/0/11", { fill: "accent2", color: "bg1", bold: true, size: 13 });
  D.box(s, 3.6, 5.9, 2.4, 0.8, "管理SW（VLAN99）", { fill: "accent1", color: "bg1", bold: true, size: 13 });
  D.box(s, 6.5, 5.9, 2.4, 0.8, "SW2 Gi1/0/11", { fill: "accent2", color: "bg1", bold: true, size: 13 });
  D.line(s, 3.4, 4.9, 1.8, 5.9, { color: "accent2", width: 2.5 }); D.line(s, 4.8, 4.9, 4.8, 5.9, { color: "accent1", width: 2.5 }); D.line(s, 6.2, 4.9, 7.7, 5.9, { color: "accent2", width: 2.5 });
  D.table(s, [["配線チェック"], ["□ PSU1→PDU-A、PSU2→PDU-B"], ["□ 2本のNICは別々のスイッチ"], ["□ BMCは管理SWへ"], ["□ ケーブル両端にラベル"], ["□ 配線表に記録"], ["□ リンクLEDの点灯を確認"]], { x: 9.3, y: 1.9, w: 3.43, colW: [3.43], size: 13, rowH: 0.55, hdrFill: "accent3" });
  await D.callout(s, "ラベル例：\n**web01 ens1f0 ⇔ SW1 Gi1/0/11**", { x: 9.3, y: 5.9, w: 3.43, h: 0.95, kind: "tip", size: 12 });

  s = D.slide("BMCの初期設定とファームウェア更新", "最初にBMCを使えるようにすると、**以降の作業はほぼ遠隔で**できる",
    "ファームウェア（BIOS・BMC・RAIDコントローラ・NIC・ディスク）は組み合わせで動作確認されているため、メーカーが配布するまとめパック（HPEのSPP、DellのLifecycle Controller経由の更新など）でそろえて更新するのが安全。");
  await D.steps(s, [
    { t: "IPアドレス設定", d: "起動時のBIOS画面やフロントパネルで、BMCに管理LANのIP（例：192.168.99.11/24）を設定" },
    { t: "パスワード変更", d: "初期パスワードを必ず変更。作業用と監視用のアカウントを分ける" },
    { t: "時刻・名前", d: "NTPサーバーとホスト名（tky-web01-bmc など）を設定し、ログの時刻をそろえる" },
    { t: "通知設定", d: "故障時のメール通知・SNMPトラップの送信先を設定" },
    { t: "ファームウェア更新", d: "BIOS・BMC・RAID・NICを、メーカーの推奨する組み合わせで最新にそろえる" },
    { t: "リモートコンソール確認", d: "ブラウザから画面が出ること、仮想メディアでISOをマウントできることを確認" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.72, gap: 0.1, titleW: 2.6, size: 14 });

  s = D.slide("BIOS / UEFI の設定", "OSを入れる前に決めておく。特に**ブートモード・仮想化支援・電源プロファイル**は後から変えると影響が大きい",
    "ブートモードをインストール後にUEFIとBIOS（レガシー）で切り替えると、OSが起動しなくなる。仮想化支援機能はハイパーバイザーを入れる場合に必須。電源復旧時の動作は、停電から戻ったときに自動で電源を入れるかどうかを決める設定で、無人の拠点では特に重要。");
  D.table(s, [
    ["設定項目", "推奨・一般的な値", "理由"],
    ["ブートモード", "UEFI", "GPT・セキュアブートを使える。後から変えると起動しない"],
    ["セキュアブート", "有効（OSが対応していれば）", "署名のないブートローダを起動させない"],
    ["起動順序", "仮想メディア → 内蔵ディスク", "インストール時はISOから、その後はディスクから"],
    ["仮想化支援", "VT-x / AMD-V、VT-d / IOMMU 有効", "ハイパーバイザーを入れるなら必須"],
    ["電源プロファイル", "パフォーマンス重視", "省電力でCPUのクロックが下がり遅くなるのを防ぐ"],
    ["ハイパースレッディング", "有効（一般的には）", "論理CPUが2倍。用途やライセンスで判断"],
    ["電源復旧時の動作", "前回の状態 / 常にON", "停電から戻ったときに自動で起動させる"],
    ["時刻", "UTC（Linuxの場合）", "OSがタイムゾーンを持つ。WindowsはローカルタイムのことがあるのでOSに合わせる"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.4, 3.4, 6.33], size: 14, rowH: 0.53, boldFirst: true });

  s = D.slide("RAIDの構成", "コントローラのユーティリティ（BIOS画面やBMC）で、**物理ディスクから仮想ディスクを作る**",
    "初期化（イニシャライズ）にはファスト（先頭だけ）とフル（全領域）がある。フル初期化は時間がかかるが、不良セクタを事前に見つけられる。キャッシュ方式はバッテリー（フラッシュ）保護があるときだけライトバックにする。");
  await D.flow(s, [
    { t: "ディスク確認", d: "全ディスクが Ready / Unconfigured Good か" },
    { t: "VD0 作成", d: "ディスク0・1 で RAID1（OS用）" },
    { t: "VD1 作成", d: "ディスク2〜4 で RAID5（データ用）" },
    { t: "ホットスペア", d: "ディスク5 をグローバルホットスペアに" },
    { t: "キャッシュ設定", d: "ライトバック（保護あり）・初期化" },
    { t: "起動ディスク", d: "VD0 を起動デバイスに設定" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.3, size: 13, gap: 0.24, titleH: 0.45 });
  // ディスク図
  const dk = ["0", "1", "2", "3", "4", "5"];
  dk.forEach((d, i) => {
    const c = i < 2 ? "accent2" : i < 5 ? "accent1" : "accent6";
    D.box(s, 0.6 + i * 1.05, 4.75, 0.9, 1.3, `ディスク\n${d}`, { fill: c, color: c === "accent6" ? "text1" : "bg1", bold: true, size: 12 });
  });
  D.text(s, "VD0：RAID1（OS）", { x: 0.6, y: 4.4, w: 2.0, h: 0.3, size: 12, bold: true, color: "accent2", margin: 0 });
  D.text(s, "VD1：RAID5（データ）", { x: 2.7, y: 4.4, w: 3.0, h: 0.3, size: 12, bold: true, color: "accent1", margin: 0 });
  D.text(s, "HS", { x: 5.85, y: 4.4, w: 0.9, h: 0.3, size: 12, bold: true, align: "center", margin: 0 });
  D.text(s, "OSから見ると /dev/sda（VD0）と /dev/sdb（VD1）の2台のディスクになる", { x: 0.6, y: 6.2, w: 6.2, h: 0.6, size: 13, bold: true, margin: 0 });
  await D.callout(s, "**作り直すとデータは消える**。既存データのあるディスクでは操作しない。ディスクの番号（スロット）を目視とユーティリティの両方で確認", { x: 7.1, y: 4.4, w: 5.63, h: 1.15, kind: "warn", size: 13 });
  await D.callout(s, "演習環境の **お題 P-4** で、ディスクを選んで RAID1・RAID5・ホットスペアを作る操作を体験できる", { x: 7.1, y: 5.7, w: 5.63, h: 1.15, kind: "tip", size: 13, icon: "FaTerminal" });

  // ========== 3 ==========
  D.section("3", "OSインストールと初期設定", "Rocky Linux 9 を例に、インストールから「使える状態」にするまでの定番手順");

  s = D.slide("OSインストール（Rocky Linux 9）", "BMCの仮想メディアにISOをマウントして起動。インストーラーの各項目に**パラメータシートの値**を入れていく",
    "最小インストールは不要なパッケージを入れないため、攻撃される入り口が減り更新も少なくて済む。必要なものは後から dnf で入れる。インストール先のディスクを間違えると既存データを消してしまうため、容量と名前（VD0＝OS用）を必ず確認する。");
  D.table(s, [
    ["インストーラーの項目", "設定する値（例）", "ポイント"],
    ["言語・キーボード", "日本語 / 日本語キーボード", "サーバーなら英語を選ぶ現場もある"],
    ["時刻と日付", "アジア / 東京、ネットワーク時刻は後で設定", "タイムゾーンは Asia/Tokyo"],
    ["ソフトウェアの選択", "最小限のインストール", "不要なものを入れない"],
    ["インストール先", "VD0（480GB）・カスタム", "パラメータシートどおりに分割（LVM）"],
    ["KDUMP", "有効", "カーネルが落ちたときの調査用メモリダンプ"],
    ["ネットワークとホスト名", "tky-web01（IPは後でボンディング設定）", "ここで固定IPを入れてもよい"],
    ["rootパスワード", "設定（SSHでのrootログインは許可しない）", "金庫で管理"],
    ["ユーザーの作成", "admin（管理者にする＝wheel）", "普段の作業はこのユーザー"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.9, 4.8, 4.43], size: 14, rowH: 0.53, boldFirst: true });

  s = D.slide("初期設定チェックリスト", "OSが入っただけでは「使える状態」ではない。**どのサーバーでも必ずやる14項目**",
    "この14項目はほとんどの現場で共通。手順書やAnsibleのPlaybookにしておけば、何台作っても同じ品質になる。最後の再起動確認は省略しがちだが、--permanent の付け忘れや enable 忘れ、fstab の誤りはここで見つかる。");
  const chk = [
    ["ホスト名", "hostnamectl"], ["IP・ボンディング", "nmcli"], ["名前解決", "DNS・/etc/hosts"], ["時刻同期", "chrony"],
    ["パッケージ更新", "dnf update"], ["ユーザーとsudo", "useradd・wheel"], ["SSH設定", "鍵認証・root禁止"], ["ファイアウォール", "firewall-cmd"],
    ["SELinux", "Enforcing 確認"], ["ログ転送", "rsyslog"], ["不要サービス停止", "systemctl disable"], ["監視エージェント", "zabbix-agent2"],
    ["バックアップ設定", "対象と世代"], ["再起動確認", "すべて元どおりか"],
  ];
  chk.forEach(([t, d], i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 0.6 + col * 3.07, y = 1.85 + row * 1.27;
    const c = ["accent1", "accent2", "accent5", "accent4"][row];
    D.rect(s, x, y, 2.9, 1.12, { fill: "bg2", round: true });
    D.chip(s, x + 0.15, y + 0.15, 0.5, 0.5, String(i + 1), c, { size: 14 });
    D.text(s, t, { x: x + 0.78, y: y + 0.12, w: 2.05, h: 0.5, size: 15, bold: true, valign: "middle", margin: 0 });
    D.text(s, d, { x: x + 0.78, y: y + 0.62, w: 2.05, h: 0.4, size: 13, color: "accent3", margin: 0 });
  });
  await D.callout(s, "演習環境の **お題 L-1〜L-5・L-10** がこの順番に対応", { x: 6.74, y: 5.66, w: 5.99, h: 1.12, kind: "tip", size: 14, icon: "FaTerminal" });

  s = D.slide("ホスト名とネットワーク（nmcli）", "Rocky Linux 9 のネットワークは **NetworkManager** が管理する。設定は `nmcli` で行う",
    "nmcli で設定した内容は /etc/NetworkManager/system-connections/ に保存され、再起動後も残る。リモート（SSH）でIPアドレスを変えると、その瞬間に接続が切れる。IPの変更はBMCのリモートコンソールから行うと安全。");
  D.code(s, "# ホスト名\nhostnamectl set-hostname tky-web01\n\n# 単一NICの場合\nnmcli con mod ens1f0 ipv4.method manual \\\n  ipv4.addresses 192.168.10.11/24 \\\n  ipv4.gateway 192.168.10.1 \\\n  ipv4.dns \"192.168.10.53 192.168.10.54\"\nnmcli con up ens1f0\n\n# 確認\nip -br addr\nip route\nping -c 3 192.168.10.1", { x: 0.6, y: 1.85, w: 5.9, h: 5.0, size: 13, title: "基本" });
  D.code(s, "# ボンディング（active-backup）\nnmcli con add type bond con-name bond0 ifname bond0 \\\n  bond.options \"mode=active-backup,miimon=100\"\nnmcli con add type ethernet con-name bond0-p1 \\\n  ifname ens1f0 master bond0\nnmcli con add type ethernet con-name bond0-p2 \\\n  ifname ens1f1 master bond0\nnmcli con mod bond0 ipv4.method manual \\\n  ipv4.addresses 192.168.10.11/24 ipv4.gateway 192.168.10.1\nnmcli con up bond0\n\n# どちらのNICが使われているか\ncat /proc/net/bonding/bond0", { x: 6.75, y: 1.85, w: 5.98, h: 3.95, size: 12, title: "冗長化（ボンディング）" });
  await D.callout(s, "**mode=active-backup**（片方待機）はスイッチ側の設定が不要。**802.3ad（LACP）**は両方使えるがスイッチ側にもLACP設定が必要", { x: 6.75, y: 5.95, w: 5.98, h: 0.9, kind: "info", size: 12 });

  s = D.slide("時刻同期・パッケージ・ユーザー", "時刻は**ログと認証の土台**、更新は**安全の土台**、ユーザーは**操作の記録の土台**",
    "chronyc sources の行頭が ^* なら、その時刻源と同期できている。dnf update の後にカーネルが更新された場合は再起動で新しいカーネルに切り替わる。sudo を使える wheel グループに入れたユーザーは、一度ログインし直すと権限が有効になる。");
  D.code(s, "# タイムゾーンと時刻同期\ntimedatectl set-timezone Asia/Tokyo\nvi /etc/chrony.conf\n#  pool 2.rocky.pool.ntp.org iburst  ← 行頭に#\n#  server 192.168.10.123 iburst      ← 追加\nsystemctl enable --now chronyd\nsystemctl restart chronyd\nchronyc sources        # ^* が同期中の時刻源\ntimedatectl            # NTP service: active", { x: 0.6, y: 1.85, w: 6.3, h: 3.2, size: 12, title: "時刻" });
  D.code(s, "# パッケージ更新\ndnf -y update\ndnf history            # 更新履歴\nneeds-restarting -r    # 再起動が必要か（dnf-utils）", { x: 0.6, y: 5.25, w: 6.3, h: 1.6, size: 12, title: "更新" });
  D.code(s, "# 管理ユーザー（インストール時に作っていない場合）\nuseradd admin\npasswd admin\nusermod -aG wheel admin   # sudo を許可\nid admin                  # groups に wheel\n\n# 公開鍵を置く（手元のPCから）\nssh-copy-id admin@192.168.10.11\n\n# sudo の確認\nsu - admin\nsudo whoami               # root と表示されればOK", { x: 7.15, y: 1.85, w: 5.58, h: 5.0, size: 12, title: "ユーザーとsudo" });

  s = D.slide("SSH・ファイアウォール・SELinux", "入口を絞る3点セット。**今のSSHセッションを閉じずに**、別のセッションで確認してから終える",
    "Rocky Linux 9 の sshd は /etc/ssh/sshd_config.d/ の設定ファイルも読み込み、同じ項目は先に読んだ値が優先される。インストーラーが 01-permitrootlogin.conf を作っている場合はそちらも確認する。sshd -t で書式の誤りを事前に確認できる。");
  D.code(s, "# /etc/ssh/sshd_config（または sshd_config.d/ 配下）\nPermitRootLogin no\nPasswordAuthentication no    # 鍵でログインできることを確認してから\n\nsshd -t                      # 書式チェック（何も出なければOK）\nsystemctl restart sshd\n# ★今のセッションは閉じず、別ウィンドウで ssh admin@... を試す", { x: 0.6, y: 1.85, w: 12.13, h: 2.0, size: 12, title: "SSH" });
  D.code(s, "firewall-cmd --get-active-zones\nfirewall-cmd --permanent --add-service=http\nfirewall-cmd --permanent --add-service=https\nfirewall-cmd --permanent --remove-service=cockpit\nfirewall-cmd --reload\nfirewall-cmd --list-all", { x: 0.6, y: 4.05, w: 6.3, h: 2.8, size: 12, title: "firewalld" });
  D.code(s, "getenforce                  # Enforcing のまま使う\nsestatus\n# 公開ディレクトリを変えたらラベルを合わせる\nsemanage fcontext -a -t httpd_sys_content_t \\\n  \"/data/www(/.*)?\"\nrestorecon -Rv /data/www", { x: 7.15, y: 4.05, w: 5.58, h: 2.8, size: 12, title: "SELinux" });

  s = D.slide("データ領域の追加（LVM＋fstab）", "VD1（/dev/sdb）をLVMで束ね、/data にマウントして**再起動後も自動でマウント**されるようにする",
    "fstab にはデバイス名（/dev/sdb など）ではなくUUIDかLVMのパス（/dev/mapper/...）を書く。/dev/sdX の番号はディスクの認識順で変わることがあるため。mount -a でエラーが出ないことを確認してから再起動する。");
  D.code(s, "lsblk                                  # sdb が見えるか\npvcreate /dev/sdb\nvgcreate datavg /dev/sdb\nlvcreate -n datalv -l 100%FREE datavg  # 空き全部\nmkfs.xfs /dev/datavg/datalv\nmkdir /data\n\n# 自動マウント\necho '/dev/mapper/datavg-datalv /data xfs defaults 0 0' >> /etc/fstab\nsystemctl daemon-reload\nmount -a                               # エラーが出ないこと\ndf -h /data", { x: 0.6, y: 1.85, w: 7.4, h: 5.0, size: 13, title: "手順" });
  await D.cards(s, [
    { title: "なぜ LVM か", body: "容量が足りなくなったらディスクを足して `lvextend -r` するだけ。止めずに拡張できる", color: "accent1" },
    { title: "fstab の書き方", body: "UUID か /dev/mapper のパスで書く。/dev/sdb は認識順で変わることがある", color: "accent2" },
    { title: "必ず mount -a", body: "書き間違いのまま再起動すると emergency mode。BMCのコンソールからしか直せない", color: "accent4" },
  ], { x: 8.3, y: 1.85, w: 4.43, h: 5.0, cols: 1, size: 13, titleSize: 15, gapY: 0.15 });

  // ========== 4 ==========
  D.section("4", "ミドルウェアの構築", "Web・DBを立て、3層をつなぎ、冗長化・監視・ログ転送・バックアップまで");

  s = D.slide("Webサーバー（Apache）の構築", "インストール → 起動と自動起動 → FW許可 → コンテンツ配置 → 確認。**この5段はどのミドルウェアでも同じ**",
    "Apacheの設定は /etc/httpd/conf/httpd.conf と /etc/httpd/conf.d/*.conf に分かれている。独自の設定は conf.d に別ファイルで置くと、パッケージ更新で本体の設定が置き換わっても影響を受けにくい。HTTPSにする場合は mod_ssl を入れ、証明書と秘密鍵を /etc/pki/tls 配下に置く。");
  D.code(s, "dnf -y install httpd\nsystemctl enable --now httpd\nfirewall-cmd --permanent --add-service=http\nfirewall-cmd --reload\n\necho '<h1>tky-web01</h1>' > /var/www/html/index.html\ncurl -I http://localhost/          # HTTP/1.1 200 OK\n\n# 設定を変えたら\napachectl configtest               # Syntax OK\nsystemctl reload httpd", { x: 0.6, y: 1.85, w: 6.9, h: 4.0, size: 13, title: "手順" });
  D.table(s, [
    ["場所", "中身"],
    ["/etc/httpd/conf/httpd.conf", "本体の設定"],
    ["/etc/httpd/conf.d/", "追加の設定（ここに置く）"],
    ["/var/www/html/", "公開するファイル"],
    ["/var/log/httpd/access_log", "アクセスの記録"],
    ["/var/log/httpd/error_log", "エラーの記録"],
  ], { x: 7.8, y: 1.85, w: 4.93, colW: [2.9, 2.03], size: 12, rowH: 0.48 });
  await D.callout(s, "うまく表示されないときの順番：`systemctl status` → `ss -tlnp` → `firewall-cmd --list-all` → SELinux（`ausearch -m avc`）→ ログ", { x: 7.8, y: 4.95, w: 4.93, h: 1.9, kind: "point", size: 13 });
  await D.callout(s, "Nginx の場合も流れは同じ：`dnf install nginx` → `/etc/nginx/nginx.conf`・`conf.d/` → `/usr/share/nginx/html`", { x: 0.6, y: 6.05, w: 6.9, h: 0.8, kind: "info", size: 12 });

  s = D.slide("DBサーバー（MariaDB）の構築", "初期のセキュリティ設定をしてから、**アプリ用のDB・ユーザー・接続元**を最小限で作る",
    "mysql_secure_installation では、rootのパスワード設定、匿名ユーザーの削除、rootのリモートログイン禁止、testデータベースの削除をまとめて行える。DBへの通信はAPやWebのネットワークからだけ許可するため、サービス全体ではなく送信元を絞ったルール（rich rule）を使う。");
  D.code(s, "dnf -y install mariadb-server\nsystemctl enable --now mariadb\nmysql_secure_installation          # root設定・匿名ユーザー削除など\n\nmysql -u root -p\n  CREATE DATABASE shop CHARACTER SET utf8mb4;\n  CREATE USER 'app'@'192.168.10.%' IDENTIFIED BY '********';\n  GRANT SELECT, INSERT, UPDATE, DELETE ON shop.* TO 'app'@'192.168.10.%';\n  FLUSH PRIVILEGES;\n\n# Webの網からだけ 3306 を許可\nfirewall-cmd --permanent --add-rich-rule='rule family=\"ipv4\" \\\n  source address=\"192.168.10.0/24\" service name=\"mysql\" accept'\nfirewall-cmd --reload", { x: 0.6, y: 1.85, w: 8.0, h: 5.0, size: 12, title: "手順（db01：192.168.20.31）" });
  await D.cards(s, [
    { title: "データ領域", body: "`/var/lib/mysql` は別LVに。容量監視の対象にする", color: "accent1" },
    { title: "設定ファイル", body: "`/etc/my.cnf.d/` に追記。例：`bind-address`、`innodb_buffer_pool_size`", color: "accent2" },
    { title: "確認", body: "`ss -tlnp | grep 3306`、`mysql -u app -p -h 127.0.0.1`", color: "accent5" },
  ], { x: 8.9, y: 1.85, w: 3.83, h: 5.0, cols: 1, size: 13, titleSize: 15, gapY: 0.15 });

  s = D.slide("3層をつなぐ（Web → DB）", "それぞれ単体で動いても、**つながらなければシステムではない**。経路上の関門を1つずつ確認する",
    "SELinuxはhttpdが外部のDBへ接続することを初期状態では許可していない。PHPなどのWebアプリからDBへつなぐ場合は setsebool -P httpd_can_network_connect_db on が必要。-P を付けないと再起動で元に戻る。");
  D.box(s, 0.6, 2.0, 2.4, 1.3, "tky-web01\n192.168.10.11", { fill: "accent1", color: "bg1", bold: true, size: 14 });
  D.box(s, 10.33, 2.0, 2.4, 1.3, "tky-db01\n192.168.20.31", { fill: "accent2", color: "bg1", bold: true, size: 14 });
  const gates = [["① ルーティング", "GWを越えて届くか\nping・ip route"], ["② DB側FW", "3306が許可されているか\nfirewall-cmd"], ["③ 待ち受け", "外から受けているか\nss -tlnp・bind-address"], ["④ DBユーザー", "接続元が合っているか\nGRANT"]];
  gates.forEach(([t, d], i) => D.box(s, 3.25 + i * 1.77, 1.95, 1.65, 1.4, `**${t}**\n${d}`, { fill: "bg2", size: 11, line: "accent3" }));
  D.line(s, 3.05, 3.55, 10.28, 3.55, { color: "accent1", width: 2.5 });
  D.text(s, "mysql -h 192.168.20.31 -u app -p shop", { x: 3.25, y: 3.6, w: 6.9, h: 0.4, size: 14, bold: true, color: "accent1", align: "center", margin: 0 });
  D.code(s, "# web01 で：DBクライアントで直接つないでみる\ndnf -y install mariadb\nmysql -h 192.168.20.31 -u app -p shop -e 'SELECT 1;'\n\n# Webアプリ（PHP）からつなぐ場合\ndnf -y install php php-mysqlnd\nsetsebool -P httpd_can_network_connect_db on   # SELinux の許可\nsystemctl restart httpd", { x: 0.6, y: 4.2, w: 7.6, h: 2.65, size: 12 });
  await D.callout(s, "**つながらないときのエラーで場所が分かる**\n・応答なし（タイムアウト）→ ①②\n・Connection refused → ③\n・Access denied → ④", { x: 8.45, y: 4.2, w: 4.28, h: 2.65, kind: "point", size: 13 });

  s = D.slide("Windows Server の初期構築", "GUI（サーバーマネージャー）でも、**PowerShell** でも同じことができる。手順書にはコマンドで残すと再現しやすい",
    "Server Core（GUIなし）では sconfig というメニューでホスト名・IP・更新・リモートデスクトップなどを設定できる。表示名で指定するコマンドは日本語版ではグループ名が日本語になる（例：リモート デスクトップ）。");
  D.code(s, "# ホスト名（再起動が必要）\nRename-Computer -NewName \"tky-ad01\" -Restart\n# IPアドレス・DNS\nNew-NetIPAddress -InterfaceAlias \"Ethernet\" -IPAddress 192.168.10.50 `\n  -PrefixLength 24 -DefaultGateway 192.168.10.1\nSet-DnsClientServerAddress -InterfaceAlias \"Ethernet\" `\n  -ServerAddresses 192.168.10.53\n# タイムゾーン・時刻同期\nSet-TimeZone -Id \"Tokyo Standard Time\"\nw32tm /query /status\n# 役割の追加（例：Web、AD）\nInstall-WindowsFeature -Name Web-Server -IncludeManagementTools\nInstall-WindowsFeature -Name AD-Domain-Services -IncludeManagementTools\nInstall-ADDSForest -DomainName \"corp.example.local\" -InstallDns\n# リモートデスクトップを許可\n$ts = 'HKLM:\\System\\CurrentControlSet\\Control\\Terminal Server'\nSet-ItemProperty $ts -Name fDenyTSConnections -Value 0\nEnable-NetFirewallRule -DisplayGroup \"Remote Desktop\"", { x: 0.6, y: 1.85, w: 8.3, h: 5.0, size: 11, title: "PowerShell（管理者）" });
  D.table(s, [
    ["Linux", "Windows"],
    ["hostnamectl", "Rename-Computer"],
    ["nmcli", "New-NetIPAddress"],
    ["timedatectl", "Set-TimeZone"],
    ["dnf install", "Install-WindowsFeature"],
    ["systemctl", "Get-Service / Set-Service"],
    ["firewall-cmd", "New-NetFirewallRule"],
    ["dnf update", "Windows Update（WSUS）"],
  ], { x: 9.2, y: 1.85, w: 3.53, colW: [1.35, 2.18], size: 12, rowH: 0.47 });
  await D.callout(s, "Server Core なら `sconfig` のメニューで初期設定できる", { x: 9.2, y: 5.85, w: 3.53, h: 1.0, kind: "info", size: 12 });

  s = D.slide("冗長化の構築：VIPの切り替え", "2台のWebで1つの**VIP（仮想IP）**を持ち合い、片方が止まったらもう片方が引き継ぐ",
    "keepalived は VRRP というプロトコルでVIPを持ち合う。priority の大きい方が MASTER になる。VRRPの通信（プロトコル番号112）がファイアウォールで止められていると、両方が MASTER になってしまうため許可が必要。本格的なHAクラスタでは Pacemaker を使う。");
  D.code(s, "dnf -y install keepalived\nvi /etc/keepalived/keepalived.conf\n\nvrrp_instance WEB_VIP {\n    state MASTER            # web02 は BACKUP\n    interface bond0\n    virtual_router_id 51\n    priority 100            # web02 は 90\n    advert_int 1\n    virtual_ipaddress {\n        192.168.10.10/24\n    }\n}\n\nfirewall-cmd --permanent --add-rich-rule='rule protocol value=\"vrrp\" accept'\nfirewall-cmd --reload\nsystemctl enable --now keepalived", { x: 0.6, y: 1.85, w: 7.0, h: 5.0, size: 12, title: "keepalived（web01）" });
  await D.flow(s, [
    { t: "通常", d: "web01 が VIP .10 を持つ", color: "accent1" },
    { t: "停止", d: "web01 が止まり、VRRP の通知が途絶える", color: "accent4" },
    { t: "切り替え", d: "web02 が数秒で VIP を引き継ぐ", color: "accent2" },
  ], { x: 7.9, y: 1.85, w: 4.83, h: 2.6, size: 13, gap: 0.22, titleH: 0.45 });
  D.code(s, "# 確認：どちらがVIPを持っているか\nip -br addr show bond0\n# 試験：web01で\nsystemctl stop keepalived\n# → web02 に .10 が移る", { x: 7.9, y: 4.65, w: 4.83, h: 2.2, size: 12, title: "切り替え試験" });

  s = D.slide("監視・ログ転送・バックアップ", "作って終わりではなく、**壊れたら気づける・後から調べられる・戻せる**状態にしてから引き渡す",
    "rsyslog の転送先は @ がUDP、@@ がTCP。監視ではサービスの死活だけでなく、ディスク使用率・CPU・メモリ・ログのエラー文字列なども対象にする。バックアップは取得だけでなく、テストでリストアまで確認しておく。");
  D.code(s, "# /etc/rsyslog.d/forward.conf\n*.* @@192.168.99.50:514     # @@=TCP @=UDP\n\nsystemctl restart rsyslog\nlogger \"test from tky-web01\"   # 届くか確認", { x: 0.6, y: 1.85, w: 6.0, h: 2.1, size: 12, title: "ログ転送（rsyslog）" });
  D.code(s, "# Zabbixのリポジトリを追加後\ndnf -y install zabbix-agent2\nvi /etc/zabbix/zabbix_agent2.conf\n  Server=192.168.99.50\n  ServerActive=192.168.99.50\n  Hostname=tky-web01\nsystemctl enable --now zabbix-agent2\nfirewall-cmd --permanent --add-port=10050/tcp", { x: 0.6, y: 4.15, w: 6.0, h: 2.7, size: 12, title: "監視（Zabbix エージェント）" });
  D.code(s, "# /etc/cron.d/backup（毎日2:00に設定ファイルを保存）\n0 2 * * * root tar czf /backup/etc_$(date +\\%F).tar.gz /etc\n\n# DB（db01）\n30 2 * * * root mysqldump --single-transaction -u root \\\n  shop > /backup/shop_$(date +\\%F).sql\n\n# 7日より古いものを消す\n0 4 * * * root find /backup -mtime +7 -delete", { x: 6.85, y: 1.85, w: 5.88, h: 3.25, size: 12, title: "バックアップ（cron の例）" });
  D.table(s, [
    ["監視項目の例", "しきい値の例"],
    ["死活（ping・ポート）", "応答なしで即通知"],
    ["ディスク使用率", "80%警告・90%重大"],
    ["CPU・メモリ", "90%が5分続いたら"],
    ["ログ", "error・panic の文字列"],
  ], { x: 6.85, y: 5.3, w: 5.88, colW: [2.9, 2.98], size: 12, rowH: 0.3 });

  // ========== 5 ==========
  D.section("5", "テストと引き渡し", "「動いた」ではなく「設計どおりに動き、壊れても設計どおりに耐える」ことを証拠つきで示す");

  s = D.slide("テストの種類と観点", "**設定値・機能・障害・再起動・運用**の5つの観点で確かめる。障害テストは本番前にしかできない");
  D.table(s, [
    ["種類", "目的", "やり方の例"],
    ["設定値確認（単体）", "パラメータシートどおりか", "hostnamectl、ip a、lsblk、df、getenforce などの出力を1項目ずつ突き合わせ"],
    ["機能テスト", "サービスが期待どおり動くか", "curl でWeb表示、WebからDBへ接続、時刻同期、ログ転送の到着"],
    ["障害テスト", "壊れても設計どおり耐えるか", "LAN抜線・電源1本抜き・ディスク抜去・サービス停止でVIP切替"],
    ["再起動テスト", "設定が永続化されているか", "reboot 後にIP・マウント・サービス・FW・SELinuxがすべて元どおり"],
    ["性能テスト", "要件の性能が出るか", "負荷ツールで同時アクセス、応答時間・CPU・I/Oを測定"],
    ["運用テスト", "運用手順で回せるか", "監視アラートの発報、バックアップからのリストア、停止・起動手順"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.4, 3.1, 6.63], size: 14, rowH: 0.66, boldFirst: true });

  s = D.slide("テスト仕様書の例", "**手順・期待結果・実際の結果・証跡**をセットで残す。画面のコピーやコマンド結果が証跡になる");
  D.table(s, [
    ["No", "項目", "手順", "期待結果", "結果"],
    ["1", "ホスト名", "hostnamectl", "Static hostname: tky-web01", { t: "OK", color: "accent2", b: true }],
    ["2", "IPアドレス", "ip -br addr show bond0", "192.168.10.11/24", { t: "OK", color: "accent2", b: true }],
    ["3", "NIC冗長", "ens1f0 のケーブルを抜く", "ping が継続、bonding の Active が ens1f1 に", { t: "OK", color: "accent2", b: true }],
    ["4", "電源冗長", "PSU1 の電源ケーブルを抜く", "稼働継続、BMCに電源異常の記録と通知", { t: "OK", color: "accent2", b: true }],
    ["5", "RAID", "データ用ディスクを1本抜く", "Degraded → ホットスペアでリビルド開始", { t: "OK", color: "accent2", b: true }],
    ["6", "VIP切替", "web01 で keepalived を停止", "web02 が 192.168.10.10 を引き継ぐ", { t: "OK", color: "accent2", b: true }],
    ["7", "時刻同期", "chronyc sources", "^* 192.168.10.123", { t: "OK", color: "accent2", b: true }],
    ["8", "Web", "curl -I http://192.168.10.10/", "HTTP/1.1 200 OK", { t: "OK", color: "accent2", b: true }],
    ["9", "再起動", "reboot", "全サービス自動起動・/data マウント", { t: "NG→再試験OK", color: "accent4", b: true }],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [0.55, 1.6, 3.4, 4.88, 1.7], size: 13, rowH: 0.42 });
  await D.callout(s, "NGは隠さず記録し、**原因・対処・再試験の結果**まで書く（No.9 は fstab の記載漏れ → 修正 → 再試験OK）", { x: 0.6, y: 6.25, w: 12.13, h: 0.6, kind: "warn", size: 13 });

  s = D.slide("よくあるつまずきと切り分け", "切り分けは**下の層から順に**。「物理 → IP → ポート → サービス → アプリ」の順に疑うと迷わない",
    "「再起動したら設定が消えた」は初期構築で最も多いトラブル。firewall-cmd の --permanent 忘れ、systemctl enable 忘れ、nmcli ではなく ip コマンドで一時的に設定したIP、fstab への記載漏れが典型。");
  await D.flow(s, [
    { t: "物理", d: "リンクLED・ip link" },
    { t: "IP", d: "ip a・ping GW" },
    { t: "ポート", d: "ss -tlnp・FW" },
    { t: "サービス", d: "systemctl status" },
    { t: "アプリ", d: "ログ・設定" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 1.5, size: 13, gap: 0.3, titleH: 0.4 });
  D.table(s, [
    ["症状", "よくある原因", "確認するコマンド"],
    ["Webが見えない", "httpd停止、FW未許可、SELinux", "systemctl status、firewall-cmd --list-all"],
    ["再起動したら設定が消えた", "--permanent・enable 忘れ、fstab 未記載", "systemctl is-enabled、cat /etc/fstab"],
    ["SSHで入れない", "sshd設定ミス、鍵の権限、FW", "BMCコンソールから sshd -t、journalctl -u sshd"],
    ["起動しない（emergency）", "fstab の書き間違い", "BMCコンソールで fstab 修正 → mount -a"],
    ["ディスクがいっぱい", "ログ肥大、削除済みファイルの掴み", "df -h、du -sh /var/*、lsof | grep deleted"],
    ["時刻がずれる", "chrony未設定・NTPへの通信不可", "chronyc sources、timedatectl"],
  ], { x: 0.6, y: 3.55, w: 12.13, colW: [2.8, 4.2, 5.13], size: 13, rowH: 0.43, boldFirst: true });

  s = D.slide("運用への引き継ぎ", "構築チームがいなくなっても**運用チームだけで回せる**状態にして渡す");
  await D.cards(s, [
    { icon: "FaBook", title: "完成図書", body: ["基本設計書・構成図", "パラメータシート（最終版）", "テスト仕様書と結果・証跡", "配線表・ラック図"], color: "accent1" },
    { icon: "FaListCheck", title: "運用手順書", body: ["起動・停止の順番（DB→AP→Webの逆順など）", "バックアップとリストア", "障害時の連絡と一次対応", "パッチ適用・再起動の手順"], color: "accent2" },
    { icon: "FaKey", title: "管理情報", body: ["アカウント一覧（パスワードは金庫）", "保守契約・連絡先・シリアル番号", "ライセンス・サポート期限（EOL）"], color: "accent5" },
    { icon: "FaChartLine", title: "監視と定常作業", body: ["監視項目としきい値・通知先", "定期作業（ログ確認・容量確認・月次パッチ）", "部品交換時はBMCのログを保存"], color: "accent4" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 5.0, cols: 4, size: 13, titleSize: 15, gapP: 6 });

  s = D.slide("演習環境（サンドボックス）との対応", "この資料の手順は、ブラウザの演習環境でお題として**実際に操作して確認**できる");
  D.table(s, [
    ["お題", "内容", "この資料の該当ページ"],
    ["P-1〜P-3", "ラッキングと配線、BMC初期設定、BIOS/UEFI設定", "2. 物理作業"],
    ["P-4", "RAID構成（RAID1・RAID5・ホットスペア）", "RAIDの構成"],
    ["P-5", "Rocky Linux 9 のインストール", "OSインストール"],
    ["L-1〜L-5", "ホスト名・IP、時刻同期、ユーザーとsudo、SSH、ファイアウォール", "3. 初期設定"],
    ["L-6", "データ領域の追加（LVM・fstab）", "データ領域の追加"],
    ["L-7〜L-9", "Webサーバー、DBサーバー、3層の接続", "4. ミドルウェア"],
    ["L-10", "再起動テスト", "テストの種類と観点"],
    ["T-1〜T-3", "障害対応（Webが見えない・ディスク満杯・起動後にサービスが上がらない）", "よくあるつまずき"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [1.8, 6.8, 3.53], size: 14, rowH: 0.53, boldFirst: true });

  s = D.slide("まとめ", "次は **仮想編①**。ここまでの「1台の物理サーバー」を、ソフトウェアで分けて使うしくみへ");
  await D.cards(s, [
    { icon: "FaClipboardList", title: "要件は非機能が肝", body: "可用性・性能・運用・移行・セキュリティ・環境を数字で合意", color: "accent1" },
    { icon: "FaTableList", title: "パラメータシートが正", body: "すべての設定値を1か所に。構築とテストはこの表を基準にする", color: "accent2" },
    { icon: "FaPlug", title: "物理は分けてつなぐ", body: "電源はA/B系、NICは別スイッチ、BMCは管理LAN、両端にラベル", color: "accent5" },
    { icon: "FaTerminal", title: "初期設定は14項目", body: "ホスト名〜再起動確認まで。手順書やAnsibleで毎回同じに", color: "accent4" },
    { icon: "FaLink", title: "つながって初めて完成", body: "Web→DBは ルート・FW・待ち受け・GRANT・SELinux の関門を通す", color: "accent1" },
    { icon: "FaVial", title: "壊して確かめる", body: "障害テストと再起動テストは本番前にしかできない。証跡を残す", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 5.0, cols: 3, size: 13, titleSize: 15 });
};
