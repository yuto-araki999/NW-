// 物理サーバー編 ① サーバーの概念と種類
const { seriesMap } = require("./common");

module.exports = async (D) => {
  let s;
  D.titleSlide({
    series: "物理サーバー編 ①",
    title: "サーバーの概念と種類",
    subtitle: "サーバーとは何か。どんな部品でできていて、どんな種類があり、どこでどう守られて動いているのか",
  });

  s = D.slide("このシリーズの全体像", "物理編で「1台のサーバー」を理解してから、仮想編で「1台を分けて使う」しくみへ進む");
  await seriesMap(D, s, "p1");

  s = D.slide("この資料で学ぶこと", "用語の丸暗記より、「なぜそうなっているか」をつなげて覚えるほうが早く身につく");
  await D.steps(s, [
    { n: "01", t: "サーバーとは", d: "クライアントとの関係、IPアドレス・ポート・プロセス、PCとの違い（RAS）" },
    { n: "02", t: "ハードウェア構成", d: "CPU・メモリ・ストレージ・拡張カード・電源・ファン・BMC" },
    { n: "03", t: "筐体とメーカー", d: "タワー・ラック・ブレード、汎用サーバーとアプライアンス" },
    { n: "04", t: "役割別のサーバー", d: "Web・AP・DB・DNS・DHCP・NTP・認証・監視など。Web 3層構成" },
    { n: "05", t: "サーバーOS", d: "Linux と Windows Server の違い、サポート期限の考え方" },
    { n: "06", t: "設置環境と冗長化", d: "データセンター、可用性の数字、冗長化技術、クラスタと負荷分散" },
    { n: "07", t: "仕事と学び方", d: "要件定義〜運用までの流れと成果物、学習ロードマップ" },
  ], { x: 0.6, y: 1.8, w: 12.13, rowH: 0.62, gap: 0.09, titleW: 2.7 });

  // ========== 01 ==========
  D.section("01", "サーバーとは", "サーバーは「機械の名前」ではなく「役割の名前」。まずはクライアントとの関係から押さえる");

  s = D.slide("サーバーは「役割」の名前", "**サービスを提供する側**がサーバー、**利用する側**がクライアント。PCでもサーバーになれる",
    "サーバーとクライアントは立場の名前。WebサーバーはブラウザにとってはサーバーだがDBサーバーにとってはクライアントになる、というように1台が両方の立場を持つことはよくある。サーバー専用機は、この役割を止めずに長期間こなすための機械。");
  await D.icon(s, "FaLaptop", 0.9, 2.1, 0.9, "accent3");
  await D.icon(s, "FaMobileScreen", 0.9, 3.25, 0.9, "accent3");
  D.text(s, "クライアント\n（ブラウザ）", { x: 0.55, y: 4.25, w: 1.6, h: 0.7, size: 14, bold: true, align: "center", margin: 0 });
  D.line(s, 2.2, 2.75, 7.6, 2.75, { color: "accent1", width: 2.5 });
  D.text(s, "① リクエスト　GET /index.html", { x: 2.6, y: 2.3, w: 4.8, h: 0.4, size: 15, bold: true, color: "accent1", margin: 0 });
  D.line(s, 7.6, 3.75, 2.2, 3.75, { color: "accent2", width: 2.5 });
  D.text(s, "② レスポンス　200 OK ＋ HTML", { x: 2.6, y: 3.82, w: 4.8, h: 0.4, size: 15, bold: true, color: "accent2", margin: 0 });
  D.rect(s, 7.8, 1.95, 2.3, 2.6, { fill: "bg2", round: true });
  await D.icon(s, "FaServer", 8.5, 2.15, 0.9, "accent1");
  D.text(s, "Webサーバー\n`httpd` が待ち受け", { x: 7.85, y: 3.2, w: 2.2, h: 0.9, size: 14, bold: true, align: "center", margin: 0 });
  D.line(s, 10.15, 3.25, 10.85, 3.25, { color: "accent3", width: 2 });
  D.rect(s, 10.9, 1.95, 1.83, 2.6, { fill: "bg2", round: true });
  await D.icon(s, "FaDatabase", 11.37, 2.15, 0.9, "accent2");
  D.text(s, "DBサーバー\nWebから見ると\nサーバー", { x: 10.9, y: 3.2, w: 1.83, h: 1.0, size: 13, bold: true, align: "center", margin: 0 });
  await D.cards(s, [
    { title: "役割（ソフト）としてのサーバー", body: "ネットワーク越しの依頼を待ち受け、処理して結果を返すプログラム。Linuxでは**デーモン**、Windowsでは**サービス**と呼ぶ", color: "accent1" },
    { title: "機械（ハード）としてのサーバー", body: "その役割を24時間365日止めずに動かすための専用コンピューター。壊れにくく、壊れても止まらない工夫がある", color: "accent2" },
    { title: "1台が両方の立場になる", body: "WebサーバーはブラウザにとってはサーバーだがDBにとってはクライアント。通信の向きで立場が決まる", color: "accent5" },
  ], { x: 0.6, y: 5.0, w: 12.13, h: 1.85, cols: 3, titleSize: 15, size: 13 });

  s = D.slide("IPアドレス・ポート・プロセス", "通信先は「IPアドレス＋ポート番号」で決まる。そのポートで待ち受けているプロセスが応答する",
    "ss -tlnp コマンドで、どのプロセスがどのポートで待ち受けているかを確認できる。サービスが起動しているのに繋がらないときは、待ち受けアドレス（127.0.0.1 だけになっていないか）とファイアウォールを確認する。");
  D.rect(s, 0.6, 1.85, 6.2, 3.3, { fill: "bg2", round: true });
  D.text(s, "サーバー web01　IP: 192.168.10.11", { x: 0.8, y: 1.95, w: 5.8, h: 0.4, size: 15, bold: true, margin: 0 });
  const ports = [["22", "sshd", "accent3"], ["80", "httpd", "accent1"], ["3306", "mariadbd", "accent2"]];
  ports.forEach(([p, proc, c], i) => {
    const y = 2.5 + i * 0.85;
    D.chip(s, 0.85, y, 1.1, 0.65, ":" + p, c, { size: 16 });
    D.line(s, 2.0, y + 0.32, 2.6, y + 0.32, { color: "accent3", width: 1.5 });
    D.box(s, 2.65, y, 1.9, 0.65, proc, { fill: "bg1", line: c, bold: true, size: 15 });
  });
  D.text(s, ["**IP**＝建物の住所", "**ポート**＝部屋番号", "**プロセス**＝担当者"], { x: 4.75, y: 2.5, w: 2.0, h: 2.4, size: 13, bullet: false, gap: 16, margin: 0 });
  D.code(s, "$ ss -tlnp\nState  Local Address:Port  Process\nLISTEN 0.0.0.0:22          sshd\nLISTEN 0.0.0.0:80          httpd\nLISTEN 0.0.0.0:3306        mariadbd", { x: 0.6, y: 5.35, w: 6.2, h: 1.5, size: 12, title: "待ち受けポートの確認" });
  D.table(s, [
    ["ポート", "プロトコル", "用途"],
    ["22/tcp", "SSH", "Linuxのリモート操作"],
    ["25/tcp", "SMTP", "メール送信"],
    ["53/udp,tcp", "DNS", "名前解決"],
    ["67,68/udp", "DHCP", "IPアドレス自動配布"],
    ["80/tcp", "HTTP", "Web"],
    ["123/udp", "NTP", "時刻同期"],
    ["443/tcp", "HTTPS", "暗号化Web"],
    ["445/tcp", "SMB", "Windowsファイル共有"],
    ["514/udp", "Syslog", "ログ転送"],
    ["3306/tcp", "MySQL", "MySQL / MariaDB"],
    ["5432/tcp", "PostgreSQL", "PostgreSQL"],
    ["3389/tcp", "RDP", "Windowsのリモート操作"],
  ], { x: 7.1, y: 1.85, w: 5.63, colW: [1.45, 1.5, 2.68], size: 13, rowH: 0.385 });

  s = D.slide("サーバーとPCは何が違う？", "中身の部品は似ているが、**「止めない」「壊れても直せる」**ための作りがまったく違う",
    "RASはReliability（信頼性）、Availability（可用性）、Serviceability（保守性）の頭文字。サーバー選定や設計の場面でよく出てくる。");
  D.table(s, [
    ["観点", "パソコン", "サーバー"],
    ["稼働時間", "使うときだけ", "24時間365日を前提"],
    ["部品の品質", "一般向け", "ECCメモリ・高耐久SSDなど業務向け"],
    ["故障への備え", "ほぼなし", "冗長電源・RAID・NIC冗長・ホットスワップ"],
    ["拡張性", "CPU1個・メモリ数十GB", "CPU2個以上・メモリ数TB・ディスク多数"],
    ["管理方法", "画面の前で操作", "BMCで遠隔から電源・画面・ログを操作"],
    ["設置場所", "机の上", "サーバールーム・データセンターのラック"],
    ["OS", "Windows 11 / macOS", "Linux / Windows Server"],
    ["保守", "壊れたら買い替え", "保守契約（翌営業日・24時間オンサイト）"],
  ], { x: 0.6, y: 1.85, w: 8.1, colW: [1.6, 2.5, 4.0], size: 14, rowH: 0.52, boldFirst: true });
  await D.cards(s, [
    { icon: "FaShieldHalved", title: "Reliability 信頼性", body: "壊れにくい。ECCでメモリのビット誤りを訂正する", color: "accent1" },
    { icon: "FaArrowsRotate", title: "Availability 可用性", body: "壊れても止まらない。部品を二重化しておく", color: "accent2" },
    { icon: "FaScrewdriverWrench", title: "Serviceability 保守性", body: "直しやすい。電源を入れたまま部品を交換できる", color: "accent5" },
  ], { x: 9.0, y: 1.85, w: 3.73, h: 4.95, cols: 1, layout: "row", iconSize: 0.45, titleSize: 15, size: 13, gapY: 0.18 });

  // ========== 02 ==========
  D.section("02", "ハードウェア構成", "CPU・メモリ・ストレージ・拡張カード・電源・ファン、そしてサーバー特有の BMC");

  s = D.slide("サーバーの中身を見てみる", "2Uラックサーバーを上から見た図。**前から吸気して後ろへ排気**する流れに沿って部品が並ぶ",
    "前面にディスク、その後ろにファン、中央にCPUとメモリ、背面側に拡張カード・電源・ネットワークポートという配置がほぼ共通。冷気は前面から入り背面から出るので、ラックでは前面を通路（コールドアイル）側に向ける。");
  D.rect(s, 0.6, 1.85, 7.7, 4.95, { fill: "bg2", line: "accent3", lineW: 1.5, round: true, radius: 0.04 });
  D.text(s, "前面", { x: 0.75, y: 1.9, w: 0.9, h: 0.3, size: 12, bold: true, color: "accent3", margin: 0 });
  D.text(s, "背面", { x: 7.35, y: 1.9, w: 0.8, h: 0.3, size: 12, bold: true, color: "accent3", margin: 0, align: "right" });
  for (let i = 0; i < 8; i++) D.box(s, 0.75, 2.25 + i * 0.55, 0.85, 0.47, "SSD", { fill: "accent3", color: "bg1", size: 11, bold: true, radius: 0.03 });
  for (let i = 0; i < 6; i++) { D.rect(s, 1.85, 2.35 + i * 0.72, 0.55, 0.55, { fill: "bg1", line: "accent3", ellipse: true }); await D.icon(s, "FaFan", 1.935, 2.435 + i * 0.72, 0.38, "accent3", { circle: false }); }
  D.text(s, "ファン", { x: 1.7, y: 6.45, w: 0.85, h: 0.3, size: 11, bold: true, align: "center", margin: 0 });
  for (const cy of [2.3, 4.45]) {
    D.box(s, 3.35, cy, 1.15, 1.15, "CPU", { fill: "accent1", color: "bg1", bold: true, size: 15, radius: 0.04 });
    for (let k = 0; k < 4; k++) { D.rect(s, 2.75 + k * 0.13, cy - 0.05, 0.08, 1.25, { fill: "accent2" }); D.rect(s, 4.65 + k * 0.13, cy - 0.05, 0.08, 1.25, { fill: "accent2" }); }
  }
  D.text(s, "メモリ（DIMM）", { x: 2.6, y: 3.65, w: 2.7, h: 0.3, size: 11, bold: true, color: "accent2", align: "center", margin: 0 });
  D.box(s, 5.4, 2.25, 1.65, 0.5, "RAIDカード", { fill: "accent5", color: "bg1", size: 12, bold: true, radius: 0.03 });
  D.box(s, 5.4, 2.85, 1.65, 0.5, "NIC 25GbE", { fill: "accent5", color: "bg1", size: 12, bold: true, radius: 0.03 });
  D.box(s, 5.4, 3.45, 1.65, 0.5, "HBA / GPU", { fill: "accent5", color: "bg1", size: 12, bold: true, radius: 0.03 });
  D.text(s, "PCIeスロット", { x: 5.4, y: 3.98, w: 1.65, h: 0.3, size: 11, bold: true, color: "accent5", align: "center", margin: 0 });
  D.box(s, 5.4, 4.55, 1.65, 0.7, "BMC\n（管理用チップ）", { fill: "accent4", color: "bg1", size: 12, bold: true, radius: 0.03 });
  D.box(s, 7.2, 2.25, 0.95, 2.35, "NIC\n管理\nUSB\nVGA", { fill: "bg1", line: "accent3", size: 12, bold: true, radius: 0.03 });
  D.box(s, 7.2, 4.75, 0.95, 0.9, "電源\n1", { fill: "text2", color: "bg1", size: 12, bold: true, radius: 0.03 });
  D.box(s, 7.2, 5.75, 0.95, 0.9, "電源\n2", { fill: "text2", color: "bg1", size: 12, bold: true, radius: 0.03 });
  D.line(s, 2.55, 6.55, 6.9, 6.55, { color: "accent1", width: 2 });
  D.text(s, "風の流れ", { x: 4.2, y: 6.2, w: 1.2, h: 0.3, size: 11, bold: true, color: "accent1", margin: 0, align: "center" });
  D.table(s, [
    ["部品", "役割"],
    ["ドライブベイ", "SSD/HDDを前から抜き差し（ホットスワップ）"],
    ["ファン", "前→後へ風を送る。1台壊れても冷やせる数"],
    ["CPU", "計算の中心。2ソケット構成が多い"],
    ["メモリ", "作業机。CPUごとに専用のスロット"],
    ["PCIe拡張", "RAID・ネットワーク・SAN接続などを追加"],
    ["BMC", "OSと無関係に動く管理用の小さなPC"],
    ["電源×2", "片方が壊れても動き続ける（冗長）"],
  ], { x: 8.55, y: 1.85, w: 4.18, colW: [1.35, 2.83], size: 13, rowH: 0.6, boldFirst: true });

  s = D.slide("CPU：ソケット・コア・スレッド", "OSから見えるCPU数は **ソケット数 × コア数 × スレッド数**。用途とライセンスで選び方が変わる",
    "ハイパースレッディング（SMT）は1コアで2つの処理を同時に受け付ける仕組み。性能が2倍になるわけではない。Oracle DatabaseやSQL Server、Windows Serverはコア数で費用が決まるため、コアを増やすとライセンス費用も増える点に注意。");
  // 図
  D.box(s, 0.6, 1.9, 1.6, 2.4, "サーバー\n1台", { fill: "text2", color: "bg1", bold: true, size: 16 });
  D.line(s, 2.25, 3.1, 2.75, 3.1, { color: "accent3", width: 2 });
  D.box(s, 2.8, 1.9, 1.7, 1.1, "ソケット1\nCPU", { fill: "accent1", color: "bg1", bold: true, size: 14 });
  D.box(s, 2.8, 3.2, 1.7, 1.1, "ソケット2\nCPU", { fill: "accent1", color: "bg1", bold: true, size: 14 });
  D.line(s, 4.55, 2.45, 5.05, 2.45, { color: "accent3", width: 2 });
  D.rect(s, 5.1, 1.9, 2.6, 1.1, { fill: "bg2", round: true });
  for (let i = 0; i < 16; i++) D.rect(s, 5.22 + (i % 8) * 0.3, 2.02 + Math.floor(i / 8) * 0.32, 0.24, 0.24, { fill: "accent2" });
  D.text(s, "32コア", { x: 5.2, y: 2.66, w: 2.4, h: 0.3, size: 13, bold: true, color: "accent2", margin: 0 });
  D.line(s, 7.75, 2.45, 8.25, 2.45, { color: "accent3", width: 2 });
  D.box(s, 8.3, 1.9, 1.9, 1.1, "1コア＝\n2スレッド", { fill: "bg2", bold: true, size: 14, color: "accent5" });
  D.text(s, "2 × 32 × 2 = 128 論理CPU", { x: 5.1, y: 3.3, w: 5.1, h: 0.9, size: 26, bold: true, color: "accent1", margin: 0, valign: "middle" });
  D.code(s, "$ lscpu\nCPU(s):              128\nThread(s) per core:  2\nCore(s) per socket:  32\nSocket(s):           2\nNUMA node(s):        2", { x: 10.4, y: 1.9, w: 2.33, h: 2.4, size: 11 });
  await D.cards(s, [
    { title: "用途で選ぶ", body: ["仮想化基盤・Web：**コア数**重視", "DB・バッチ：**クロック**（GHz）も重視", "製品：Intel Xeon / AMD EPYC"], color: "accent1" },
    { title: "ライセンスに直結", body: ["Windows Server・SQL Server・Oracleはコア課金", "「速そうだから多めに」は費用が膨らむ"], color: "accent4" },
    { title: "NUMA（ヌーマ）", body: ["CPUごとに近いメモリがある", "反対側のCPUのメモリは少し遅い", "大きなVMやDBの設計で効いてくる"], color: "accent5" },
  ], { x: 0.6, y: 4.55, w: 12.13, h: 2.3, cols: 3, size: 13, titleSize: 15 });

  s = D.slide("メモリ：ECC と容量の考え方", "メモリは「作業机」。足りなくなるとディスクを使うスワップが起き、急激に遅くなる",
    "free -h の available が実際に使える量の目安。buff/cache はファイルの読み込みキャッシュで、必要になればアプリに回される。used だけを見て「足りない」と判断しない。");
  await D.cards(s, [
    { icon: "FaShieldHalved", title: "ECCメモリ", body: "1ビットの誤りを自動で訂正し、2ビットの誤りを検出する。サーバーでは必須", color: "accent1" },
    { icon: "FaMemory", title: "RDIMM", body: "レジスタ付きのメモリ。1枚あたりの容量を大きくでき、多数挿しても安定する", color: "accent2" },
    { icon: "FaGripLines", title: "チャネルに均等に挿す", body: "CPUごとのメモリチャネルに同じ枚数・容量で挿すと帯域が最大になる。偏ると遅くなる", color: "accent5" },
    { icon: "FaCalculator", title: "容量の見積もり", body: "OS ＋ ミドルウェア ＋ DBのキャッシュ ＋ 余裕（3割程度）。DBはメモリが多いほど速い", color: "accent4" },
  ], { x: 0.6, y: 1.85, w: 7.3, h: 4.95, cols: 2, size: 13, titleSize: 15 });
  D.code(s, "$ free -h\n       total  used  free  buff/cache  available\nMem:    62Gi  18Gi  4Gi      40Gi        43Gi\nSwap:  4.0Gi    0B 4Gi", { x: 8.2, y: 1.85, w: 4.53, h: 1.6, size: 11, title: "メモリ使用量の確認" });
  D.table(s, [
    ["項目", "読み方"],
    ["total", "搭載量"],
    ["used", "アプリが使用中"],
    ["buff/cache", "読み込みキャッシュ（空けられる）"],
    ["available", "実際に使える量の目安"],
    ["Swap used", "0以外が続くならメモリ不足"],
  ], { x: 8.2, y: 3.7, w: 4.53, colW: [1.4, 3.13], size: 13, rowH: 0.5, boldFirst: true });

  s = D.slide("ストレージ装置の種類", "接続方式（インターフェース）で速さが大きく変わる。**用途に合わせて選ぶ**のが基本",
    "IOPSは1秒あたりに処理できる読み書きの回数。DBのように小さなデータをランダムに読み書きする処理ではIOPSが重要で、バックアップのように大きなデータを順番に書く処理ではMB/sの転送速度が重要になる。数値は製品で大きく異なるので目安として見る。");
  D.table(s, [
    ["種類", "接続", "速さの目安（IOPS）", "特徴", "主な用途"],
    ["HDD", "SATA / SAS", "100〜250程度", "大容量で安い。回転部品があり壊れやすい", "バックアップ・アーカイブ・ファイル置き場"],
    ["SATA SSD", "SATA", "数万程度", "安価なSSD。片側1経路", "OS領域・一般的なサーバー"],
    ["SAS SSD", "SAS", "10万程度〜", "2経路（デュアルポート）で業務向け", "DB・仮想基盤・ストレージ装置"],
    ["NVMe SSD", "PCIe直結", "数十万〜100万以上", "CPUに近く最速。U.2 / M.2 / E3.S", "高負荷DB・仮想基盤・分析"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [1.5, 1.5, 2.3, 3.6, 3.23], size: 14, rowH: 0.62, boldFirst: true });
  await D.cards(s, [
    { title: "2.5インチ / 3.5インチ", body: "ベイの大きさ。SSDは2.5インチ、大容量HDDは3.5インチが多い", color: "accent1" },
    { title: "ホットスワップ", body: "電源を入れたまま抜き差しできる。RAIDと組み合わせて故障ディスクを交換する", color: "accent2" },
    { title: "耐久性 DWPD", body: "1日に全容量の何倍まで書き込めるか。読み込み中心は1、書き込みが多いなら3以上", color: "accent5" },
    { title: "IOPS と MB/s", body: "DBは読み書きの回数（IOPS）、バックアップは転送量（MB/s）が効く", color: "accent4" },
  ], { x: 0.6, y: 5.15, w: 12.13, h: 1.7, cols: 4, size: 13, titleSize: 15 });

  s = D.slide("拡張カード・電源・ファン", "サーバーの「止まらない」は、**部品を2つ以上載せておく**ことで実現している");
  await D.cards(s, [
    { icon: "FaLayerGroup", title: "RAIDコントローラ", body: ["複数ディスクを1つに束ね、故障に備える", "書き込みキャッシュ＋バッテリー（フラッシュ）保護で高速化", "例：Dell PERC、HPE Smart Array"], color: "accent1" },
    { icon: "FaNetworkWired", title: "NIC（ネットワークカード）", body: ["1 / 10 / 25 / 100GbE", "端子：RJ45（銅線）、SFP+ / SFP28（光・DAC）", "2ポート以上を別スイッチにつなぎ冗長化"], color: "accent2" },
    { icon: "FaPlug", title: "電源ユニット（PSU）", body: ["2台搭載の **1+1冗長** が基本", "それぞれ別系統の電源（A系・B系）につなぐ", "ホットスワップで交換できる"], color: "accent5" },
    { icon: "FaFan", title: "ファン", body: ["1台壊れても冷やせる数を載せる（N+1）", "温度上昇はCPU性能低下や停止の原因", "BMCで回転数と温度を監視"], color: "accent4" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.1, cols: 4, size: 13, titleSize: 15, gapP: 6 });
  await D.callout(s, "ほかの拡張カード：**HBA**（ファイバーチャネルでSANストレージに接続）、**GPU**（AI・画像処理）。OCPスロットやオンボードNICを持つ機種も多い", { x: 0.6, y: 6.15, w: 12.13, h: 0.7, kind: "info" });

  s = D.slide("BMC：OSが止まっても使える管理口", "サーバー本体とは別に動く小さなコンピューター。**データセンターに行かずに**電源や画面を操作できる",
    "BMCは Baseboard Management Controller。標準規格として古くからIPMIがあり、現在はREST APIのRedfishが主流。BMCのポートは管理専用のネットワーク（管理LAN）につなぎ、インターネットや業務ネットワークからは触れないようにする。");
  await D.icon(s, "FaUserGear", 0.75, 2.6, 0.8, "accent3");
  D.text(s, "管理者PC", { x: 0.5, y: 3.45, w: 1.3, h: 0.3, size: 13, bold: true, align: "center", margin: 0 });
  D.line(s, 1.7, 3.0, 2.6, 3.0, { color: "accent3", width: 2 });
  D.text(s, "管理LAN", { x: 1.6, y: 2.6, w: 1.1, h: 0.3, size: 12, bold: true, color: "accent3", align: "center", margin: 0 });
  D.rect(s, 2.65, 1.9, 4.2, 2.3, { fill: "bg2", round: true });
  D.box(s, 2.85, 2.1, 1.6, 1.9, "BMC\n（iLO / iDRAC）", { fill: "accent4", color: "bg1", bold: true, size: 14 });
  D.box(s, 4.85, 2.1, 1.8, 1.9, "サーバー本体\nOSが停止中でも\nBMCは動く", { fill: "bg1", line: "accent3", size: 13, bold: true });
  const feats = [["電源操作", "電源ON/OFF・強制再起動"], ["リモートコンソール", "画面とキーボードを遠隔操作"], ["仮想メディア", "手元のISOをDVDとしてマウント"], ["センサー監視", "温度・電源・ファン・ディスク"], ["ハードウェアログ", "故障の記録（SEL）"], ["アラート通知", "メール・SNMPトラップ"]];
  feats.forEach(([t, d], i) => {
    const x = 7.1 + (i % 2) * 2.85, y = 1.9 + Math.floor(i / 2) * 0.8;
    D.box(s, x, y, 2.7, 0.68, `**${t}**\n${d}`, { fill: "bg2", size: 12, align: "left", margin: [0.04, 0.12, 0.04, 0.12] });
  });
  D.table(s, [
    ["メーカー", "BMCの名前"],
    ["HPE", "iLO（Integrated Lights-Out）"],
    ["Dell", "iDRAC"],
    ["Lenovo", "XClarity Controller（XCC）"],
    ["富士通", "iRMC"],
    ["共通の規格", "IPMI（従来）／ Redfish（REST API）"],
  ], { x: 0.6, y: 4.5, w: 6.25, colW: [1.7, 4.55], size: 13, rowH: 0.39, boldFirst: true });
  await D.callout(s, "BMCは強力な分、乗っ取られると致命的。**管理LANに分離**し、**初期パスワードは必ず変更**、ファームウェアも更新する", { x: 7.1, y: 4.5, w: 5.63, h: 1.4, kind: "warn" });
  await D.callout(s, "OSインストールは「BMCの仮想メディアでISOをマウント → リモートコンソールで操作」が定番（物理編③）", { x: 7.1, y: 6.05, w: 5.63, h: 0.8, kind: "tip", size: 13 });

  // ========== 03 ==========
  D.section("03", "筐体とメーカー", "形（筐体）の違いは、置き場所と台数、そして拡張性の違い");

  s = D.slide("タワー・ラック・ブレード", "現在のデータセンターでは**ラックマウント型が主流**。台数が多い環境ではブレード型やHCIも使われる",
    "1U（ユニット）は高さ1.75インチ＝44.45mm。標準的なラックは42U程度で、1Uサーバーなら単純計算で42台入るが、実際はスイッチ・電源・配線スペース・重量・電力の制限で減る。");
  await D.cards(s, [
    { icon: "FaBuilding", title: "タワー型", body: ["床や机の横に置く縦型", "◎ 静か・拡張スロットやディスクが多い", "△ 場所を取り、台数が増えると管理しにくい", "向き：小規模オフィス・店舗"], color: "accent3" },
    { icon: "FaServer", title: "ラックマウント型", body: ["19インチラックにネジ・レールで固定", "◎ 高密度に並べられ、配線と保守がしやすい", "△ 騒音が大きくサーバールーム向き", "向き：データセンター全般（主流）"], color: "accent1" },
    { icon: "FaTableColumns", title: "ブレード型", body: ["共通シャーシに薄い基板（ブレード）を挿す", "◎ 電源・ファン・スイッチを共有し省スペース", "△ シャーシ自体が高価、メーカー縛り", "向き：大規模な仮想化基盤"], color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 8.3, h: 4.95, cols: 3, iconSize: 0.5, size: 13, titleSize: 16, gapP: 8 });
  // ラックユニットの図
  D.text(s, "ラックの高さ単位（U）", { x: 9.2, y: 1.85, w: 3.5, h: 0.35, size: 14, bold: true, margin: 0 });
  D.rect(s, 9.2, 2.3, 3.53, 4.5, { fill: "bg2", round: true, radius: 0.04 });
  const us = [["1U", 1, "accent1", "Web・AP"], ["2U", 2, "accent2", "DB・仮想化ホスト"], ["4U", 4, "accent5", "ストレージ・GPU"]];
  let uy = 2.5;
  us.forEach(([n, u, c, d]) => {
    const h = u * 0.33;
    D.box(s, 9.4, uy, 1.6, h, n, { fill: c, color: "bg1", bold: true, size: 14, radius: 0.02 });
    D.text(s, d, { x: 11.1, y: uy, w: 1.55, h: h, size: 12, valign: "middle", margin: 0 });
    uy += h + 0.2;
  });
  D.text(s, "1U ＝ 44.45mm\n一般的なラック ＝ 42U", { x: 9.4, y: 5.85, w: 3.2, h: 0.8, size: 14, bold: true, color: "accent1", margin: 0 });

  s = D.slide("汎用サーバーとアプライアンス", "OSやソフトを自由に載せる**汎用サーバー**と、特定機能に絞った**アプライアンス**を使い分ける");
  await D.cards(s, [
    { icon: "FaServer", title: "汎用サーバー（x86 / IAサーバー）", body: ["Intel / AMDのCPUを積んだ一般的なサーバー", "Linux・Windows・ハイパーバイザーを自由に入れられる", "◎ 何にでも使える　△ 構築と保守は自分たちで行う"], color: "accent1" },
    { icon: "FaBoxOpen", title: "アプライアンス", body: ["ファイアウォール・負荷分散装置・NAS・バックアップ装置など", "OSとソフトが一体で、設定するだけで使える", "◎ 導入が早い　△ 機能の追加や変更の自由度が低い"], color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 6.6, h: 4.95, cols: 1, size: 13, titleSize: 16, gapY: 0.25 });
  D.table(s, [
    ["メーカー", "主なサーバー製品"],
    ["Dell Technologies", "PowerEdge"],
    ["HPE", "ProLiant"],
    ["Lenovo", "ThinkSystem"],
    ["富士通", "PRIMERGY"],
    ["NEC", "Express5800"],
    ["Cisco", "UCS"],
    ["Supermicro", "SuperServer"],
  ], { x: 7.5, y: 1.85, w: 5.23, colW: [2.3, 2.93], size: 14, rowH: 0.46, boldFirst: true });
  await D.callout(s, "銀行の勘定系などでは、UNIXサーバー（AIXなど）やメインフレームも現役。ただし新規はx86サーバーが中心", { x: 7.5, y: 5.75, w: 5.23, h: 1.05, kind: "info", size: 13 });

  // ========== 04 ==========
  D.section("04", "役割別のサーバー", "「何のサーバーか」は、そこで動いているソフトウェア（サービス）で決まる");

  s = D.slide("業務を提供するサーバー", "利用者が直接触れるサービスを担当する。**ポート番号もセットで覚える**とトラブル時に役立つ");
  D.table(s, [
    ["種類", "何をする", "代表的なソフト", "ポート"],
    ["Web", "HTTP/HTTPSでページや画像を返す。入口として振り分けも担う", "Apache（httpd）、Nginx、IIS", "80 / 443"],
    ["AP（アプリ）", "注文・検索などの業務処理を実行する", "Tomcat、PHP-FPM、Node.js、.NET", "8080 など"],
    ["DB（データベース）", "データを保存し、検索・更新に答える", "MySQL・MariaDB・PostgreSQL・Oracle・SQL Server", "3306 / 5432\n1521 / 1433"],
    ["メール", "SMTPで送信・中継、POP/IMAPで受信", "Postfix、Dovecot、Exchange", "25 / 587 / 993"],
    ["ファイル", "共有フォルダを提供する", "Windowsファイル共有、Samba、NFS", "445 / 2049"],
    ["プロキシ", "社内からWebへの代理アクセス・フィルタ", "Squid", "3128 / 8080"],
    ["ファイル転送", "ファイルの送受信", "OpenSSH（SFTP）、vsftpd（FTP）", "22 / 21"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.1, 4.6, 3.83, 1.6], size: 14, rowH: 0.56, boldFirst: true });

  s = D.slide("インフラを支えるサーバー", "利用者からは見えにくいが、**止まると全部が困る**サービス群。社内システムには必ずある");
  D.table(s, [
    ["種類", "何をする", "代表的なソフト", "ポート"],
    ["DNS", "名前（web01.example.jp）をIPアドレスに変換", "BIND、Unbound、Windows DNS", "53"],
    ["DHCP", "端末にIP・ゲートウェイ・DNSを自動で配る", "Kea、Windows DHCP", "67 / 68"],
    ["NTP", "全サーバーの時刻を合わせる（ログ・認証の前提）", "chrony、Windows Time", "123"],
    ["認証・ディレクトリ", "ユーザーとPCを一元管理し、ログインを認証", "Active Directory、OpenLDAP", "88 / 389 / 636"],
    ["Syslog", "各機器のログを1か所に集める", "rsyslog、syslog-ng", "514"],
    ["監視", "死活・CPU・ディスクなどを監視し通知", "Zabbix、Prometheus、SNMP", "10050 / 161"],
    ["バックアップ", "データを定期的に複製・保管", "Veeam、Arcserve、Bacula", "製品ごと"],
    ["踏み台", "管理者が本番環境に入るときの入口を1か所にする", "SSH / RDP ゲートウェイ", "22 / 3389"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.1, 4.75, 3.78, 1.5], size: 14, rowH: 0.5, boldFirst: true });

  s = D.slide("Webシステムの3層構成", "**Web・AP・DB**の3層に分けるのが定番。層ごとに増やせて、データを奥に隠せる",
    "DMZ（非武装地帯）はインターネットから届く場所。DBは内部ネットワークに置き、AP層からだけ接続を許可する。実際にはWebとAPを1台にまとめる構成（2層）も多い。");
  const tiers = [
    { x: 0.6, t: "利用者", c: "accent3", ic: "FaUsers" },
    { x: 2.45, t: "FW", c: "accent4", ic: "FaShieldHalved" },
    { x: 4.3, t: "負荷分散\n（LB）", c: "accent5", ic: "FaShuffle" },
  ];
  for (const tt of tiers) {
    D.rect(s, tt.x, 2.35, 1.5, 1.7, { fill: "bg2", round: true });
    await D.icon(s, tt.ic, tt.x + 0.45, 2.5, 0.6, tt.c);
    D.text(s, tt.t, { x: tt.x, y: 3.2, w: 1.5, h: 0.75, size: 14, bold: true, align: "center", margin: 0 });
  }
  D.line(s, 2.1, 3.2, 2.45, 3.2, { width: 2 }); D.line(s, 3.95, 3.2, 4.3, 3.2, { width: 2 }); D.line(s, 5.8, 3.2, 6.15, 3.2, { width: 2 });
  D.rect(s, 6.15, 1.85, 2.0, 2.75, { fill: "accent1", fillT: 88, round: true });
  D.text(s, "DMZ", { x: 6.15, y: 1.9, w: 2.0, h: 0.3, size: 12, bold: true, color: "accent1", align: "center", margin: 0 });
  D.box(s, 6.35, 2.3, 1.6, 0.95, "web01", { fill: "accent1", color: "bg1", bold: true, size: 14 });
  D.box(s, 6.35, 3.45, 1.6, 0.95, "web02", { fill: "accent1", color: "bg1", bold: true, size: 14 });
  D.rect(s, 8.45, 1.85, 4.28, 2.75, { fill: "accent2", fillT: 88, round: true });
  D.text(s, "内部ネットワーク", { x: 8.45, y: 1.9, w: 4.28, h: 0.3, size: 12, bold: true, color: "accent2", align: "center", margin: 0 });
  D.line(s, 8.0, 3.2, 8.6, 3.2, { width: 2 });
  D.box(s, 8.65, 2.3, 1.6, 0.95, "ap01", { fill: "accent5", color: "bg1", bold: true, size: 14 });
  D.box(s, 8.65, 3.45, 1.6, 0.95, "ap02", { fill: "accent5", color: "bg1", bold: true, size: 14 });
  D.line(s, 10.3, 3.2, 10.85, 3.2, { width: 2 });
  D.box(s, 10.9, 2.3, 1.65, 0.95, "db01\n（主）", { fill: "accent2", color: "bg1", bold: true, size: 13 });
  D.box(s, 10.9, 3.45, 1.65, 0.95, "db02\n（待機）", { fill: "bg1", line: "accent2", color: "accent2", bold: true, size: 13 });
  D.table(s, [
    ["層", "役割", "代表ソフト", "分ける理由"],
    ["Web層", "通信の受付・静的ファイル・HTTPS終端・APへ中継", "Nginx、Apache", "アクセスが増えたらWebだけ追加できる"],
    ["AP層", "ログイン・注文などの業務ロジック", "Tomcat、PHP、Python", "処理が重い層を独立して増強できる"],
    ["DB層", "データの保存・検索・整合性の維持", "MySQL、PostgreSQL", "内部に置き、APからだけ接続を許可"],
  ], { x: 0.6, y: 4.85, w: 12.13, colW: [1.2, 4.5, 2.6, 3.83], size: 13, rowH: 0.48, boldFirst: true });

  s = D.slide("DNS と DHCP のしくみ", "どちらも全サーバー・全端末が頼る基盤。止まると「ネットがつながらない」に見える",
    "キャッシュDNSサーバーは利用者の問い合わせを代わりに調べて覚えておくサーバー、権威DNSサーバー（コンテンツサーバー）はそのドメインの正解を持っているサーバー。DHCPはDiscover→Offer→Request→Ackの4ステップ（DORA）でアドレスを貸し出す。");
  D.text(s, "DNS：名前 → IPアドレス", { x: 0.6, y: 1.85, w: 6.0, h: 0.4, size: 17, bold: true, color: "accent1", margin: 0 });
  D.box(s, 0.6, 2.4, 1.5, 0.9, "端末", { fill: "bg2", bold: true, size: 14 });
  D.box(s, 2.6, 2.4, 1.9, 0.9, "キャッシュ\nDNS（社内）", { fill: "accent1", color: "bg1", bold: true, size: 13 });
  D.line(s, 2.1, 2.7, 2.6, 2.7, { width: 1.5, color: "accent1" });
  D.line(s, 2.6, 3.0, 2.1, 3.0, { width: 1.5, color: "accent2" });
  ["ルート（.）", ".jp", "example.jp\n権威DNS"].forEach((t, i) => {
    D.box(s, 5.0, 2.0 + i * 0.75, 1.6, 0.62, t, { fill: "bg2", line: "accent1", size: 12, bold: true });
    D.line(s, 4.5, 2.85, 5.0, 2.31 + i * 0.75, { width: 1.2, color: "accent3", both: true });
  });
  D.table(s, [
    ["レコード", "意味"],
    ["A / AAAA", "名前 → IPv4 / IPv6"],
    ["CNAME", "別名（www → web01）"],
    ["MX", "メールの配送先"],
    ["PTR", "IP → 名前（逆引き）"],
    ["NS / SOA", "そのゾーンの管理情報"],
  ], { x: 0.6, y: 4.4, w: 6.0, colW: [1.6, 4.4], size: 13, rowH: 0.4, boldFirst: true });
  D.text(s, "DHCP：IPアドレスを自動で貸し出す（DORA）", { x: 7.0, y: 1.85, w: 5.73, h: 0.4, size: 17, bold: true, color: "accent2", margin: 0 });
  D.box(s, 7.0, 2.4, 1.5, 3.0, "端末", { fill: "bg2", bold: true, size: 14 });
  D.box(s, 11.23, 2.4, 1.5, 3.0, "DHCP\nサーバー", { fill: "accent2", color: "bg1", bold: true, size: 14 });
  const dora = [["① Discover（誰かいますか）", true], ["② Offer（この番号はどう？）", false], ["③ Request（それをください）", true], ["④ Ack（どうぞ。期限つき）", false]];
  dora.forEach(([t, right], i) => {
    const y = 2.7 + i * 0.68;
    if (right) D.line(s, 8.55, y, 11.18, y, { width: 1.8, color: "accent2" }); else D.line(s, 11.18, y, 8.55, y, { width: 1.8, color: "accent1" });
    D.text(s, t, { x: 8.6, y: y - 0.36, w: 2.55, h: 0.32, size: 12, bold: true, align: "center", margin: 0 });
  });
  await D.callout(s, "配られるもの：**IPアドレス・サブネットマスク・デフォルトゲートウェイ・DNSサーバー・リース期間**。サーバー自身は固定IPにするのが原則", { x: 7.0, y: 5.6, w: 5.73, h: 1.25, kind: "point", size: 13 });

  // ========== 05 ==========
  D.section("05", "サーバーOS", "Linux と Windows Server が二大勢力。管理の考え方が違うので両方の「型」を知っておく");

  s = D.slide("サーバーOSの種類", "Linuxは**ディストリビューション**（配布版）ごとに系統がある。業務ではRHEL系とUbuntuが中心",
    "CentOS Linuxは開発方針の変更で終了し、CentOS 7のサポートは2024年6月に終わった。RHEL互換の後継としてRocky LinuxやAlmaLinuxが広く使われている。このシリーズの演習環境はRocky Linux 9を前提にしている。");
  await D.cards(s, [
    { icon: "FaLinux", title: "Linux（RHEL系）", body: ["Red Hat Enterprise Linux（有償サポート）", "Rocky Linux / AlmaLinux（無償・RHEL互換）", "Oracle Linux", "パッケージ管理：`dnf`（rpm）"], color: "accent4" },
    { icon: "FaUbuntu", title: "Linux（Debian系）", body: ["Ubuntu Server（LTSは長期サポート）", "Debian", "パッケージ管理：`apt`（deb）", "クラウドやコンテナでよく使われる"], color: "accent1" },
    { icon: "FaWindows", title: "Windows Server", body: ["2019 / 2022 / 2025", "エディション：Standard / Datacenter", "GUIあり（デスクトップエクスペリエンス）と Server Core", "Active Directory・ファイル共有で強い"], color: "accent5" },
    { icon: "FaBuildingColumns", title: "UNIX", body: ["AIX（IBM）、Solaris（Oracle）、HP-UX", "金融・基幹系で現役の環境が残る", "新規導入は減少", "コマンドはLinuxとほぼ共通"], color: "accent3" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.9, cols: 4, size: 13, titleSize: 15 });
  await D.callout(s, "**CentOS Linux は終了**（CentOS 7 は2024年6月にサポート終了）。RHEL互換が必要なら **Rocky Linux / AlmaLinux** が定番。演習環境は Rocky Linux 9 を使う", { x: 0.6, y: 5.95, w: 12.13, h: 0.9, kind: "warn" });

  s = D.slide("Linux と Windows Server の管理の違い", "やりたいことは同じでも、**道具と設定の置き場所が違う**。対応表で覚えると両方に強くなれる");
  D.table(s, [
    ["やりたいこと", "Linux（Rocky Linux）", "Windows Server"],
    ["リモートで操作する", "SSH でコマンド操作", "RDP（リモートデスクトップ）・PowerShell"],
    ["設定を変える", "/etc 配下のテキストファイルを編集", "サーバーマネージャー等のGUI（中身はレジストリ）"],
    ["ソフトを入れる", "dnf install httpd", "役割と機能の追加 / Install-WindowsFeature"],
    ["サービスを操作する", "systemctl start / enable", "services.msc / Start-Service・Set-Service"],
    ["ログを見る", "/var/log、journalctl", "イベントビューアー / Get-WinEvent"],
    ["ユーザーを作る", "useradd・passwd（/etc/passwd）", "ローカルユーザー、または Active Directory"],
    ["ファイアウォール", "firewalld（firewall-cmd）", "Windows Defender ファイアウォール"],
    ["IPアドレス設定", "nmcli / nmtui", "ncpa.cpl / New-NetIPAddress"],
    ["自動化", "シェルスクリプト・Ansible", "PowerShell・グループポリシー"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.4, 4.4, 5.33], size: 14, rowH: 0.46, boldFirst: true });

  s = D.slide("サポート期限（ライフサイクル）を意識する", "サポートが切れると**セキュリティ修正が出なくなる**。OSとハードの期限はずれるので計画的に更新する",
    "サーバーの更改（リプレース）は、ハードウェア保守の終了に合わせて5年前後で行うことが多い。OSのサポートが残っていても、ハードの保守が切れると部品交換ができなくなるため。EOL（End of Life）を台帳で管理しておく。");
  D.table(s, [
    ["対象", "サポート期間の目安", "補足"],
    ["RHEL / Rocky Linux / AlmaLinux", "メジャー版ごとに約10年", "例：Rocky Linux 9 は2032年まで"],
    ["Ubuntu Server LTS", "標準5年（有償で延長あり）", "2年ごとにLTSが出る"],
    ["Windows Server", "メインストリーム5年＋延長5年", "例：2016 は2027年1月に延長サポート終了"],
    ["サーバーハードウェア", "保守契約で5年程度（延長で7年前後）", "部品の供給が終わると延長できない"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.4, 3.9, 4.83], size: 14, rowH: 0.55, boldFirst: true });
  // タイムライン
  D.text(s, "よくあるズレ", { x: 0.6, y: 4.85, w: 3, h: 0.35, size: 15, bold: true, margin: 0 });
  const tx0 = 2.4, tw = 10.33, yr = tw / 10;
  for (let i = 0; i <= 10; i++) D.text(s, i + "年", { x: tx0 + i * yr - 0.3, y: 6.55, w: 0.6, h: 0.28, size: 11, color: "accent3", align: "center", margin: 0 });
  D.text(s, "OSサポート", { x: 0.6, y: 5.3, w: 1.7, h: 0.5, size: 13, bold: true, margin: 0, valign: "middle" });
  D.box(s, tx0, 5.3, yr * 10, 0.5, "Rocky Linux 9（約10年）", { fill: "accent2", color: "bg1", bold: true, size: 13, radius: 0.03 });
  D.text(s, "ハード保守", { x: 0.6, y: 5.95, w: 1.7, h: 0.5, size: 13, bold: true, margin: 0, valign: "middle" });
  D.box(s, tx0, 5.95, yr * 5, 0.5, "保守契約（5年）", { fill: "accent1", color: "bg1", bold: true, size: 13, radius: 0.03 });
  D.box(s, tx0 + yr * 5.15, 5.95, yr * 4.85, 0.5, "ここで更改（新しいハード＋OS移行）を計画", { fill: "accent4", fillT: 85, color: "accent4", bold: true, size: 13, radius: 0.03 });

  // ========== 06 ==========
  D.section("06", "設置環境と冗長化", "サーバーは単体では守りきれない。建物・電源・ネットワークまで含めて止まらない仕組みを作る");

  s = D.slide("データセンターとラック", "**電源・空調・物理セキュリティ・災害対策**がそろった専用の建物にサーバーを置く",
    "サーバーは前面から吸気して背面へ排気するので、ラック列の前面同士を向かい合わせて冷気の通路（コールドアイル）、背面同士で排気の通路（ホットアイル）を作る。重い機器はラックの下に置くと転倒しにくい。");
  D.rect(s, 0.6, 1.85, 3.2, 5.0, { fill: "text2", round: true, radius: 0.04 });
  D.rect(s, 0.72, 1.95, 0.18, 4.8, { fill: "accent4" }); D.rect(s, 3.5, 1.95, 0.18, 4.8, { fill: "accent5" });
  const rackItems = [["パッチパネル", "accent3", 0.3], ["スイッチ（ToR）×2", "accent2", 0.5], ["1U サーバー", "accent1", 0.32], ["1U サーバー", "accent1", 0.32], ["2U サーバー", "accent1", 0.62], ["2U サーバー", "accent1", 0.62], ["ストレージ", "accent5", 0.8], ["UPS（重いので下）", "accent3", 0.75]];
  let ry2 = 2.05;
  rackItems.forEach(([t, c, h]) => { D.box(s, 1.0, ry2, 2.4, h, t, { fill: c, color: "bg1", size: 11, bold: true, radius: 0.02 }); ry2 += h + 0.07; });
  
  await D.cards(s, [
    { icon: "FaBolt", title: "電源", body: "2系統で受電し、UPS（無停電電源装置）と自家発電機で停電に備える。ラック内もPDUをA系（赤）・B系（青）に分ける", color: "accent1" },
    { icon: "FaSnowflake", title: "空調", body: "前面吸気・背面排気にそろえ、コールドアイル／ホットアイルを作る。温度・湿度を常時監視", color: "accent5" },
    { icon: "FaIdCard", title: "物理セキュリティ", body: "入館申請・ICカード・生体認証・監視カメラ・ラックの施錠。作業記録も残る", color: "accent2" },
    { icon: "FaHouseCrack", title: "災害対策", body: "耐震・免震構造、水を使わないガス消火設備。重要システムは遠隔地にもう1か所（DRサイト）", color: "accent4" },
  ], { x: 4.1, y: 1.85, w: 8.63, h: 5.0, cols: 2, size: 13, titleSize: 15 });

  s = D.slide("可用性を数字で考える", "「止まらない」を数字で決める。**9が1つ増えるごとに停止時間は1/10**、費用は大きく増える",
    "MTBF（平均故障間隔）は壊れにくさ、MTTR（平均修復時間）は直す速さ。可用性を上げるには、壊れにくくするか、早く直すか、壊れても止まらないよう冗長化する。SPOF（単一障害点）は、そこが壊れると全体が止まる箇所のこと。");
  const stats = [["99%", "約3.65日", "accent3"], ["99.9%", "約8.8時間", "accent5"], ["99.99%", "約53分", "accent2"], ["99.999%", "約5分", "accent1"]];
  stats.forEach(([p, t, c], i) => {
    const x = 0.6 + i * 3.08;
    D.rect(s, x, 1.85, 2.85, 2.2, { fill: c, fillT: 88, round: true });
    D.text(s, p, { x, y: 1.98, w: 2.85, h: 0.85, size: 36, bold: true, color: c, align: "center", valign: "middle", margin: 0 });
    D.text(s, "年間の停止時間", { x, y: 2.85, w: 2.85, h: 0.35, size: 13, color: "accent3", align: "center", margin: 0 });
    D.text(s, t, { x, y: 3.2, w: 2.85, h: 0.6, size: 22, bold: true, align: "center", margin: 0 });
  });
  D.rect(s, 0.6, 4.3, 6.0, 2.55, { fill: "bg2", round: true });
  D.text(s, "可用性 ＝ MTBF ÷（MTBF ＋ MTTR）", { x: 0.8, y: 4.45, w: 5.6, h: 0.5, size: 18, bold: true, color: "accent1", margin: 0 });
  D.text(s, ["**MTBF** 平均故障間隔：どれだけ壊れにくいか", "**MTTR** 平均修復時間：どれだけ早く直せるか", "上げる方法：壊れにくい部品／早く直す体制（保守契約・予備品・手順書）／冗長化"], { x: 0.8, y: 5.05, w: 5.6, h: 1.7, size: 14, margin: 0, gap: 6 });
  await D.callout(s, "**SPOF（単一障害点）をなくす**：電源・ディスク・NIC・スイッチ・サーバー・回線…「ここが1つしかない」を探して潰していくのが冗長化設計", { x: 6.85, y: 4.3, w: 5.88, h: 2.55, kind: "point", size: 15 });

  s = D.slide("冗長化の技術マップ", "**どの層の故障に、何で備えるか**を整理する。右図はどの部品が1つ壊れても止まらない構成");
  D.table(s, [
    ["層", "想定する故障", "主な技術"],
    ["電源", "電源ユニット故障・停電", "冗長電源（1+1）、UPS、A系/B系の2系統"],
    ["ディスク", "ディスク故障", "RAID、ホットスペア"],
    ["ネットワーク", "NIC・ケーブル・スイッチ故障", "チーミング / ボンディング、スイッチ2台"],
    ["サーバー", "サーバー・OS・サービスの停止", "クラスタ（Active-Standby）、負荷分散"],
    ["サイト", "災害・建物の停電", "DRサイト、遠隔地へのバックアップ"],
    ["データ", "誤削除・ランサムウェア・破損", "バックアップ（世代管理・オフライン保管）"],
  ], { x: 0.6, y: 1.85, w: 7.3, colW: [1.4, 2.6, 3.3], size: 14, rowH: 0.66, boldFirst: true });
  // 図：サーバー1台の冗長
  D.rect(s, 9.15, 3.2, 2.35, 2.0, { fill: "bg2", line: "accent3", round: true });
  D.text(s, "サーバー", { x: 9.15, y: 3.25, w: 2.35, h: 0.3, size: 13, bold: true, align: "center", margin: 0 });
  D.chip(s, 9.3, 3.65, 0.95, 0.45, "PSU1", "accent4"); D.chip(s, 10.4, 3.65, 0.95, 0.45, "PSU2", "accent5");
  D.chip(s, 9.3, 4.2, 0.95, 0.45, "NIC1", "accent2"); D.chip(s, 10.4, 4.2, 0.95, 0.45, "NIC2", "accent2");
  D.box(s, 9.3, 4.72, 2.05, 0.38, "RAID1：SSD×2", { fill: "accent1", color: "bg1", size: 11, bold: true, radius: 0.03 });
  D.box(s, 8.2, 1.9, 1.5, 0.6, "PDU-A", { fill: "accent4", color: "bg1", bold: true, size: 13 });
  D.box(s, 11.23, 1.9, 1.5, 0.6, "PDU-B", { fill: "accent5", color: "bg1", bold: true, size: 13 });
  D.line(s, 9.75, 3.65, 9.1, 2.5, { color: "accent4", width: 2 }); D.line(s, 10.85, 3.65, 11.8, 2.5, { color: "accent5", width: 2 });
  D.box(s, 8.2, 6.1, 1.5, 0.6, "SW1", { fill: "accent2", color: "bg1", bold: true, size: 13 });
  D.box(s, 11.23, 6.1, 1.5, 0.6, "SW2", { fill: "accent2", color: "bg1", bold: true, size: 13 });
  D.line(s, 9.75, 4.65, 9.0, 6.1, { color: "accent2", width: 2 }); D.line(s, 10.85, 4.65, 11.9, 6.1, { color: "accent2", width: 2 });

  s = D.slide("クラスタと負荷分散", "サーバーそのものの故障には、**待機系に切り替える**か**複数台に振り分ける**かで備える",
    "スプリットブレインは、2台の間の通信（ハートビート）だけが切れて、両方が「相手が死んだ」と判断し同時に稼働系になってしまう状態。データ破損につながるため、クォーラム（多数決）やフェンシング（相手を強制停止）で防ぐ。");
  // Active-Standby
  D.text(s, "Active-Standby（HAクラスタ）", { x: 0.6, y: 1.85, w: 5.9, h: 0.4, size: 17, bold: true, color: "accent1", margin: 0 });
  D.box(s, 2.3, 2.35, 2.5, 0.55, "VIP 192.168.10.10", { fill: "accent6", color: "text1", bold: true, size: 13 });
  D.box(s, 0.8, 3.3, 2.2, 1.0, "node1\n稼働系", { fill: "accent1", color: "bg1", bold: true, size: 14 });
  D.box(s, 4.1, 3.3, 2.2, 1.0, "node2\n待機系", { fill: "bg2", line: "accent1", color: "accent1", bold: true, size: 14 });
  D.line(s, 3.0, 3.8, 4.1, 3.8, { color: "accent4", width: 1.5, both: true, dash: "dash" });
  D.text(s, "ハートビート", { x: 2.85, y: 3.85, w: 1.4, h: 0.3, size: 11, color: "accent4", bold: true, align: "center", margin: 0 });
  D.line(s, 3.2, 2.9, 1.9, 3.3, { color: "accent1", width: 2 });
  D.text(s, ["稼働系が止まると、待機系が **VIPとサービスを引き継ぐ**（数十秒〜数分）", "データは共有ディスクか、ミラーディスクで同期", "製品：Pacemaker、Windows Server フェールオーバークラスタリング（WSFC）、CLUSTERPRO"], { x: 0.6, y: 4.55, w: 5.9, h: 1.4, size: 13, margin: 0, gap: 6 });
  // Active-Active
  D.text(s, "Active-Active（負荷分散）", { x: 6.85, y: 1.85, w: 5.88, h: 0.4, size: 17, bold: true, color: "accent2", margin: 0 });
  D.box(s, 8.6, 2.35, 2.4, 0.6, "ロードバランサー", { fill: "accent2", color: "bg1", bold: true, size: 13 });
  ["web01", "web02", "web03"].forEach((t, i) => {
    D.box(s, 7.0 + i * 1.95, 3.45, 1.7, 0.85, t, { fill: "bg2", line: "accent2", bold: true, size: 14 });
    D.line(s, 9.8, 2.95, 7.85 + i * 1.95, 3.45, { color: "accent2", width: 1.8 });
  });
  D.text(s, ["全台が同時に処理し、LBが **ヘルスチェック** で壊れた台を外す", "台数を増やして性能を上げられる（スケールアウト）", "製品：F5 BIG-IP、HAProxy、Nginx、クラウドのLB。DNSラウンドロビンも簡易な方法"], { x: 6.85, y: 4.55, w: 5.88, h: 1.4, size: 13, margin: 0, gap: 6 });
  await D.callout(s, "**スプリットブレイン**に注意：ハートビートだけが切れると両方が稼働系になりデータが壊れる。**クォーラム（多数決）とフェンシング（相手の強制停止）**で防ぐ", { x: 0.6, y: 6.0, w: 12.13, h: 0.85, kind: "warn", size: 13 });

  // ========== 07 ==========
  D.section("07", "仕事と学び方", "サーバーエンジニアは「作る」だけでなく、決めて・確かめて・引き継ぐまでが仕事");

  s = D.slide("サーバーエンジニアの仕事の流れ", "各工程で**ドキュメント（成果物）**を作り、次の工程と運用チームへ引き継ぐ",
    "現場では、要件定義と基本設計を上流工程、構築とテストを下流工程と呼ぶことが多い。未経験から入る場合は運用・保守や構築作業から始め、手順書を読み書きしながら設計の意図を学んでいく流れが一般的。");
  await D.flow(s, [
    { t: "要件定義", d: ["何をどの水準で", "可用性・性能・セキュリティ", "▶ 要件定義書"], icon: "FaClipboardList" },
    { t: "基本設計", d: ["構成・台数・方式", "冗長化・バックアップ方針", "▶ 基本設計書・構成図"], icon: "FaPenRuler" },
    { t: "詳細設計", d: ["IP・ホスト名・設定値", "▶ パラメータシート"], icon: "FaTableList" },
    { t: "構築", d: ["ラッキング・OS・ミドル", "▶ 構築手順書・作業記録"], icon: "FaHammer" },
    { t: "テスト", d: ["設定確認・障害試験", "▶ テスト仕様書・結果"], icon: "FaVial" },
    { t: "運用・保守", d: ["監視・パッチ・障害対応", "▶ 運用手順書"], icon: "FaHeadset" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.2, size: 13, gap: 0.28 });
  await D.cards(s, [
    { title: "必要な知識", body: "Linux / Windows、ネットワーク（IP・DNS・VLAN）、ハードウェア、ミドルウェア、セキュリティ", color: "accent1" },
    { title: "現場で効く力", body: "手順書どおりに確実に作業する力、ログから原因を推理する力、変更を記録する習慣", color: "accent2" },
    { title: "このシリーズの対応", body: "要件〜テストは **物理編③**、作業の中身は **物理編②** と **サンドボックス**で練習", color: "accent5" },
  ], { x: 0.6, y: 5.3, w: 12.13, h: 1.55, cols: 3, size: 13, titleSize: 15 });

  s = D.slide("学習ロードマップ", "**ネットワーク → Linux → 構築 → Web/DB → 守り → 運用・自動化 → 仮想化・クラウド** の順が効率的");
  await D.steps(s, [
    { t: "ネットワーク基礎", d: "IPアドレス・サブネット・ポート・DNS・ルーティング（Catalystの知識がそのまま活きる）" },
    { t: "Linuxの基本操作", d: "ls / cd / cat / vi、権限、パイプ、ユーザー、パッケージ管理（dnf）" },
    { t: "OSを構築する", d: "仮想環境にRocky Linuxを入れ、IP・ホスト名・時刻・SSH・FWを設定" },
    { t: "Web / DBを立てる", d: "Apache・Nginx、MariaDB・PostgreSQL。3層構成で接続まで" },
    { t: "セキュリティ", d: "更新の適用、不要サービス停止、SSH鍵認証・root禁止、FW、SELinux" },
    { t: "運用と自動化", d: "監視（Zabbix）・ログ・バックアップ、Ansibleで構築を自動化" },
    { t: "仮想化・クラウド", d: "ハイパーバイザー（KVM / ESXi / Hyper-V）、AWS・Azure（仮想編へ）" },
  ], { x: 0.6, y: 1.85, w: 8.6, rowH: 0.62, gap: 0.08, titleW: 2.25, size: 13 });
  D.text(s, "目標にしやすい資格", { x: 9.5, y: 1.85, w: 3.23, h: 0.4, size: 15, bold: true, margin: 0 });
  await D.cards(s, [
    { title: "LinuC / LPIC レベル1", body: "Linuxの基本操作と管理", color: "accent1" },
    { title: "RHCSA", body: "RHEL系の実技試験", color: "accent4" },
    { title: "AWS SAA", body: "クラウド設計の基礎", color: "accent5" },
  ], { x: 9.5, y: 2.3, w: 3.23, h: 4.5, cols: 1, size: 13, titleSize: 14, gapY: 0.15 });

  s = D.slide("まとめ", "この資料の要点。次の **物理編②** では、サーバーの「中身」を OS・ストレージ・DB の順に見ていく");
  await D.cards(s, [
    { icon: "FaServer", title: "サーバーは役割の名前", body: "サービスを提供する側。IPアドレス＋ポートで待ち受けるプロセスが応答する", color: "accent1" },
    { icon: "FaMicrochip", title: "部品はPCと似ているが作りが違う", body: "ECC・冗長電源・ホットスワップ・BMCで「止めない・すぐ直す」", color: "accent2" },
    { icon: "FaSitemap", title: "役割で種類が決まる", body: "Web・AP・DBの3層と、DNS・DHCP・NTP・認証・監視などの基盤", color: "accent5" },
    { icon: "FaLinux", title: "OSは2系統の型を持つ", body: "Linux（/etc とコマンド）と Windows Server（GUI・PowerShell・レジストリ）", color: "accent4" },
    { icon: "FaShieldHalved", title: "冗長化はSPOF潰し", body: "電源・ディスク・NIC・サーバー・サイト・データ。層ごとに備える", color: "accent1" },
    { icon: "FaRoute", title: "仕事はドキュメントでつなぐ", body: "要件定義書 → 設計書 → パラメータシート → 手順書 → テスト結果", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 5.0, cols: 3, size: 13, titleSize: 15 });
};
