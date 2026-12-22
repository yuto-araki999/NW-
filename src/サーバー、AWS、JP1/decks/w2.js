// Windows Server 編 ② AD の概念と機能
const { winMap } = require("./win-common");
const { adTree, arrow, label } = require("./win-draw");

module.exports = async (D) => {
  let s;
  D.titleSlide({
    series: "Windows Server 編 ②",
    title: "Active Directory の\n概念と機能",
    subtitle: "ドメインと DC、FSMO、DNS と Kerberos、OU とグループ（AGDLP）、グループ ポリシーの適用の順番まで、構築と運用に必要なしくみを整理する",
  });

  s = D.slide("このシリーズの全体像", "②では、AD を作って運用するときに必ず出てくる「しくみ」と「用語」を一通り押さえる");
  await winMap(D, s, "w2");

  s = D.slide("この資料で学ぶこと", "しくみがわかると、構築の手順の意味と、障害のときにどこを見ればよいかがわかる");
  await D.steps(s, [
    { n: "01", t: "ドメインと DC", d: "ドメイン名の決め方、機能レベル、DC の中身、レプリケーション、FSMO、グローバル カタログ" },
    { n: "02", t: "DNS と認証", d: "DC を探すしくみ、Kerberos、時刻の階層、AD が使うポート" },
    { n: "03", t: "OU とオブジェクト", d: "OU とコンテナー、OU の設計、ユーザーの名前、グループのスコープ、AGDLP" },
    { n: "04", t: "グループ ポリシー", d: "GPO の中身、適用の順番、継承のブロックと強制、フィルター、ループバック、更新のタイミング" },
    { n: "05", t: "そのほかの機能", d: "パスワード ポリシー、AD のごみ箱、Windows LAPS、管理の委任" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.82, gap: 0.12, titleW: 2.9 });

  // ========== 01 ==========
  D.section("01", "ドメインと DC", "ドメイン名と機能レベルは最初に決める。DC は 2 台以上で台帳をコピーし合い、特別な役割（FSMO）を分担する");

  s = D.slide("ドメイン名の決め方", "ドメイン名はあとから簡単には変えられない。会社が持っているドメインのサブドメインにするのがおすすめ");
  D.table(s, [
    ["例", "評価", "理由"],
    ["corp.example.com", { t: "おすすめ", b: true, color: "accent2" }, "持っているドメイン（example.com）のサブドメイン。社外の DNS とぶつからない"],
    ["example.com", "注意", "社外向けの Web やメールと同じ名前になり、DNS の管理が複雑になる"],
    ["corp.local", "避ける", ".local は別の用途（mDNS）で使われる名前。証明書も取れない"],
    ["corp（ドットなし）", "使えない", "単一ラベルのドメイン名は、今の Windows では作れない・問題が多い"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.0, 1.6, 7.53], rowH: 0.72, size: 14 });
  await D.callout(s, "**NetBIOS 名**（CORP など 15 文字以内）も一緒に決める。サインイン画面の「CORP\\ユーザー名」の CORP の部分になる", { x: 0.6, y: 5.6, w: 12.13, h: 0.8, kind: "point" });

  s = D.slide("機能レベル", "フォレストとドメインの「機能レベル」で、使える機能が決まる。上げるには、すべての DC がその版以上である必要がある");
  D.table(s, [
    ["機能レベル", "条件", "主なポイント"],
    ["Windows Server 2016", "DC が 2016 以降", "Windows Server 2019・2022 で作るとこのレベル（2019・2022 のレベルはない）"],
    ["Windows Server 2025", "すべての DC が 2025", "新しいレベル。32k ページのデータベースなど、2025 の新機能が使える"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.0, 3.0, 6.13], rowH: 0.8, size: 14 });
  await D.cards(s, [
    { title: "新しく作るとき", body: "Windows Server 2025 で新しいフォレストを作るときは、2016 以上のレベルが必要", color: "accent1" },
    { title: "上げるとき", body: "古い DC を全部入れかえてから上げる。いちど上げると、ふつうは下げられない", color: "accent4" },
  ], { x: 0.6, y: 4.45, w: 12.13, h: 1.85, cols: 2, size: 14, titleSize: 16 });

  s = D.slide("DC の中に入っているもの", "DC は AD のデータベースと、全員が読むファイル置き場（SYSVOL）と、サインインの窓口を持っている");
  D.table(s, [
    ["名前", "中身", "場所・しくみ"],
    ["NTDS.dit", "AD のデータベース（ユーザー・グループ・コンピューターなど）", "C:\\Windows\\NTDS（既定）"],
    ["SYSVOL", "グループ ポリシーのファイル、ログオン スクリプト", "DC どうしで DFS レプリケーションでコピー"],
    ["NETLOGON 共有", "ログオン スクリプトの置き場（SYSVOL の中）", "PC が \\\\corp.example.com\\NETLOGON で読む"],
    ["KDC（Kerberos）", "本人確認とチケットの発行", "88 番ポート"],
    ["DNS サーバー", "AD 統合ゾーン（SRV レコードなど）", "53 番ポート。ふつうは DC に入れる"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.6, 5.5, 4.03], rowH: 0.66, size: 14, boldFirst: true });
  await D.callout(s, "DC をバックアップするときは、これらをまとめた「システム状態」を取る（④で手順を見る）", { x: 0.6, y: 6.0, w: 12.13, h: 0.7, kind: "info" });

  s = D.slide("レプリケーション（DC どうしのコピー）", "どの DC で変更しても、ほかの DC に自動でコピーされる。同じサイトの中なら、数十秒ほどで伝わる");
  D.box(s, 0.9, 2.1, 3.2, 1.0, "DC01\n（ここでユーザーを作る）", { fill: "accent1", color: "bg1", bold: true, size: 15 });
  D.box(s, 9.2, 2.1, 3.2, 1.0, "DC02\n（自動で届く）", { fill: "accent1", color: "bg1", bold: true, size: 15 });
  arrow(D, s, 4.2, 2.6, 9.1, 2.6, { width: 2.5, color: "accent2" });
  label(D, s, 4.2, 2.2, 4.9, "変更の通知 → 相手が取りに来る（RPC）", { bold: true, color: "accent2", size: 14 });
  D.table(s, [
    ["項目", "内容"],
    ["マルチマスター", "どの DC でも書き込める。同じ項目を同時に変えたら、新しいほうが勝つ"],
    ["サイト内", "変更から約 15 秒で通知。すぐにほかの DC へ伝わる"],
    ["サイト間", "既定では 180 分ごと（拠点どうしの回線を使いすぎないため）"],
    ["使う通信", "RPC（TCP 135 と 49152〜65535 の動的なポート）。途中のファイアウォールで止めない"],
  ], { x: 0.6, y: 3.45, w: 12.13, colW: [2.6, 9.53], rowH: 0.56, size: 14, boldFirst: true });
  await D.callout(s, "確認は **repadmin /replsummary**。エラー 1722（RPC サーバーを利用できません）は、ネットワークかファイアウォールの問題が多い", { x: 0.6, y: 6.3, w: 12.13, h: 0.7, kind: "tip" });

  s = D.slide("FSMO の 5 つの役割", "ほとんどの仕事はどの DC でもできるが、「1 台だけが担当する仕事」が 5 つある（操作マスター）");
  D.table(s, [
    ["役割", "範囲", "仕事", "止まったときの影響"],
    ["スキーマ マスター", "フォレストに 1 台", "AD の設計図（スキーマ）の変更", "スキーマを拡張できない（LAPS の準備など）"],
    ["ドメイン名前付けマスター", "フォレストに 1 台", "ドメインの追加・削除", "ドメインを増やせない"],
    ["PDC エミュレーター", "ドメインに 1 台", "時刻の元、パスワード変更の優先、ロックアウトの記録", "時刻がずれる、ロックアウトの調査が難しくなる"],
    ["RID マスター", "ドメインに 1 台", "新しいオブジェクトの番号（RID）の配布", "しばらくしてオブジェクトを作れなくなる"],
    ["インフラストラクチャ マスター", "ドメインに 1 台", "ほかのドメインのオブジェクトの参照の更新", "複数ドメインのときに表示が古くなる"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.0, 2.0, 3.8, 3.33], rowH: 0.7, size: 13, boldFirst: true });
  await D.callout(s, "**netdom query fsmo** で持ち主を確かめる。DC を止める保守の前には、役割をほかの DC に「転送」する", { x: 0.6, y: 6.15, w: 12.13, h: 0.7, kind: "point" });

  s = D.slide("グローバル カタログ（GC）", "フォレストのすべてのオブジェクトの「目次」を持つ DC。ふつうはすべての DC を GC にする");
  await D.cards(s, [
    { icon: "FaBookOpen", title: "フォレスト全体の目次", body: "ほかのドメインのオブジェクトも、よく使う属性だけ持っている。検索が速くなる", color: "accent1" },
    { icon: "FaRightToBracket", title: "サインインで使う", body: "ユニバーサル グループの所属や UPN（～@corp.example.com）でのサインインの確認に使う", color: "accent2" },
    { icon: "FaPlug", title: "ポート 3268", body: "GC への問い合わせは 3268（LDAPS なら 3269）。ファイアウォールの設計で忘れない", color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.2, cols: 3, size: 14, titleSize: 16 });
  await D.callout(s, "Install-ADDSDomainController は、何も指定しなければ追加の DC も GC にする（-NoGlobalCatalog で外せる）", { x: 0.6, y: 5.3, w: 12.13, h: 0.75, kind: "info" });

  // ========== 02 ==========
  D.section("02", "DNS と認証", "PC は DNS で DC を見つけ、Kerberos でチケットをもらう。時刻とポートもここで押さえる");

  s = D.slide("PC が DC を見つけるまで", "DC の場所は DNS の SRV レコードで知らせる。PC の DNS サーバーが DC を向いていないと、ここで止まる");
  await D.flow(s, [
    { t: "DNS に問い合わせ", d: "_ldap._tcp.dc._msdcs.corp.example.com の SRV レコードを引く", color: "accent2", icon: "FaMagnifyingGlass" },
    { t: "DC の一覧を受け取る", d: "dc01・dc02 と、そのポート（389）が返ってくる", color: "accent2", icon: "FaList" },
    { t: "近い DC に接続", d: "同じサイトの DC を選び、LDAP（389）で話しかける", color: "accent1", icon: "FaServer" },
    { t: "Kerberos で認証", d: "KDC（88）でチケットをもらう。以後はチケットで各サーバーに入る", color: "accent1", icon: "FaTicket" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.0, titleSize: 15, size: 14 });
  D.code(s, `PS C:\\> nltest /dsgetdc:corp.example.com
           DC: \\\\DC01.corp.example.com
      アドレス: \\\\10.30.10.11
        フラグ: PDC GC DS LDAP KDC TIMESERV WRITABLE DNS_DC ...`, { x: 0.6, y: 5.05, w: 12.13, h: 1.75, size: 13, title: "PC から、どの DC が見えているかを確かめる" });

  s = D.slide("Kerberos のしくみ", "最初にサインインのチケット（TGT）をもらい、サーバーごとに「入場券」（サービス チケット）と交換する");
  await D.steps(s, [
    { n: "1", t: "サインイン", d: "PC が DC の KDC に本人であることを示し、TGT（チケットを発行するためのチケット）をもらう" },
    { n: "2", t: "入場券をもらう", d: "ファイル サーバーを使うとき、TGT を見せて「FS01 用のサービス チケット」をもらう" },
    { n: "3", t: "サーバーに入る", d: "サービス チケットを FS01 に見せる。FS01 はチケットの中の所属グループで許可を判断する" },
    { n: "4", t: "有効期限", d: "チケットは既定で約 10 時間有効。klist でいま持っているチケットを見られる" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.8, gap: 0.12, titleW: 2.6 });
  await D.callout(s, "グループを変えても、チケットの中の所属グループは**サインインし直すか klist purge でチケットを取り直す**まで古いまま。「グループに入れたのに開けない」の原因になる", { x: 0.6, y: 5.75, w: 12.13, h: 0.95, kind: "warn" });

  s = D.slide("時刻の階層", "Kerberos は時刻が 5 分以上ずれると失敗する。ドメインの中では、上から順に時刻を合わせる");
  D.box(s, 4.6, 1.95, 4.1, 0.75, "社内の NTP サーバー（ntp1）", { fill: "accent3", color: "bg1", bold: true, size: 15 });
  arrow(D, s, 6.65, 2.7, 6.65, 3.1, { width: 2 });
  D.box(s, 4.1, 3.1, 5.1, 0.75, "PDC エミュレーターの DC（DC01）", { fill: "accent1", color: "bg1", bold: true, size: 15 });
  arrow(D, s, 6.65, 3.85, 6.65, 4.25, { width: 2 });
  D.box(s, 4.1, 4.25, 5.1, 0.75, "ほかの DC（DC02）", { fill: "accent1", fillT: 30, color: "bg1", bold: true, size: 15 });
  arrow(D, s, 6.65, 5.0, 6.65, 5.4, { width: 2 });
  D.box(s, 3.6, 5.4, 6.1, 0.75, "メンバー サーバー・社員の PC", { fill: "accent2", color: "bg1", bold: true, size: 15 });
  D.text(s, ["PDC だけ外の NTP を指定する", "w32tm /config /manualpeerlist:\"10.30.10.123,0x8\" /syncfromflags:manual /reliable:yes /update", "ほかはドメインの階層（domhier）で自動"], { x: 9.95, y: 1.95, w: 2.8, h: 4.2, size: 13, color: "accent3" });
  D.text(s, ["PDC の役割を別の DC に移したら、時刻の設定も移す", "確認は w32tm /query /source"], { x: 0.6, y: 1.95, w: 3.3, h: 2.2, size: 13, color: "accent3" });

  s = D.slide("AD が使う主なポート", "DC の前にファイアウォールがあるときは、少なくともこれらを通す。足りないと「ときどき失敗する」原因になる");
  D.table(s, [
    ["ポート", "プロトコル", "用途"],
    ["53", "TCP / UDP", "DNS"],
    ["88", "TCP / UDP", "Kerberos（認証）"],
    ["135", "TCP", "RPC エンドポイント マッパー（レプリケーションなど）"],
    ["389 / 636", "TCP（389 は UDP も）", "LDAP / LDAPS（ディレクトリの読み書き）"],
    ["445", "TCP", "SMB（SYSVOL・NETLOGON の読み込み、グループ ポリシー）"],
    ["464", "TCP / UDP", "Kerberos のパスワード変更"],
    ["3268 / 3269", "TCP", "グローバル カタログ（LDAP / LDAPS）"],
    ["123", "UDP", "時刻（W32Time）"],
    ["49152〜65535", "TCP", "RPC の動的なポート（レプリケーション・管理）"],
    ["9389", "TCP", "AD Web サービス（AD の PowerShell・管理センター）"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.4, 2.9, 6.83], rowH: 0.44, size: 13, boldFirst: true });

  // ========== 03 ==========
  D.section("03", "OU とオブジェクト", "OU の作り方、ユーザーの名前、グループのスコープ。アクセス許可の定番「AGDLP」をここで覚える");

  s = D.slide("OU とコンテナーの違い", "Users や Computers は「コンテナー」で、GPO をリンクできない。会社の設計は OU で作る");
  D.table(s, [
    ["", "コンテナー（CN=Users など）", "OU（組織単位）"],
    ["作られ方", "AD を作ると自動でできる", "自分で作る（New-ADOrganizationalUnit）"],
    ["GPO のリンク", "できない", "できる"],
    ["管理の委任", "しにくい", "OU ごとに任せられる"],
    ["既定の置き場所", "新しいユーザー（Users）・PC（Computers）が入る", "redircmp・redirusr で既定の置き場所にできる"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.4, 4.6, 5.13], rowH: 0.7, size: 14, boldFirst: true });
  await D.callout(s, "ドメインに参加した直後の PC が「会社の GPO を受け取らない」ときは、まず Computers コンテナーに入ったままになっていないかを見る", { x: 0.6, y: 5.6, w: 12.13, h: 0.85, kind: "warn" });

  s = D.slide("OU の設計の考え方", "OU は「GPO をどう当てたいか」と「だれに管理を任せたいか」で決める。組織図をそのまま写さない");
  adTree(D, s, 0.6, 1.85, { w: 6.6, h: 4.75, dcs: false });
  D.text(s, ["**ユーザーとコンピューターを分ける**：ユーザー向けとコンピューター向けの GPO を別々に当てられる", "**部署の OU はその下に**：部署ごとの設定やドライブの割り当てに使う", "**深くしすぎない**：3〜4 段くらいまで。深いと継承がわかりにくい", "**消されないように保護**：OU は既定で「誤って削除されないよう保護」が付く", "**グループと管理者は別の OU**：Groups・Admins を分けると管理しやすい"], { x: 7.45, y: 1.85, w: 5.28, h: 4.75, size: 14, gap: 8 });

  s = D.slide("ユーザーの名前はいくつもある", "同じ社員でも、場面によって使う名前が違う。手順書や PowerShell で迷わないように整理する");
  D.table(s, [
    ["名前", "例", "使う場面"],
    ["表示名（Name・CN）", "山田 太郎", "管理ツールでの見た目。DN の一部になる"],
    ["ログオン名（sAMAccountName）", "t.yamada", "CORP\\t.yamada でサインイン。Get-ADUser -Identity に使う"],
    ["UPN", "t.yamada@corp.example.com", "メール形式でのサインイン。クラウドとの同期でも大事"],
    ["識別名（DN）", "CN=山田 太郎,OU=Sales,OU=Users,OU=Corp,DC=corp,…", "AD の中の住所。-Path や -Identity に使う"],
    ["SID", "S-1-5-21-…-1104", "アクセス許可の中で実際に使われる番号。名前を変えても変わらない"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.3, 4.6, 4.23], rowH: 0.72, size: 13, boldFirst: true });
  await D.callout(s, "Get-ADUser -Identity に表示名（山田 太郎）を渡すと見つからない。ログオン名か DN を使う", { x: 0.6, y: 6.15, w: 12.13, h: 0.7, kind: "tip" });

  s = D.slide("グループの種類とスコープ", "種類は「セキュリティ」か「配布」、スコープは「どこのメンバーを入れられ、どこで使えるか」");
  D.table(s, [
    ["スコープ", "入れられるメンバー", "使える場所", "よくある使い方"],
    ["グローバル（G）", "同じドメインのユーザー・グローバル グループ", "フォレストのどこでも", "部署・役割のまとまり（GG_Sales）"],
    ["ドメイン ローカル（DL）", "ユーザー・グローバル・ユニバーサル・ドメイン ローカル", "同じドメインの中", "資源のアクセス許可（DL_FS01_Sales_RW）"],
    ["ユニバーサル（U）", "フォレストのユーザー・グローバル・ユニバーサル", "フォレストのどこでも", "複数ドメインにまたがるまとまり"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.6, 4.0, 2.4, 3.13], rowH: 0.85, size: 14, boldFirst: true });
  await D.callout(s, "アクセス許可に使うのは**セキュリティ グループ**。配布グループはメールの宛先用で、アクセス許可には使えない", { x: 0.6, y: 5.6, w: 12.13, h: 0.8, kind: "point" });

  s = D.slide("AGDLP：アクセス許可の定番", "アカウント（A）→ グローバル（G）→ ドメイン ローカル（DL）→ アクセス許可（P）の順につなぐ");
  const ax = 0.6, ay = 2.0, bw = 2.7, bh = 1.15, g = 0.45;
  [["A：アカウント", "山田さん・佐藤さん", "accent3"], ["G：グローバル", "GG_Sales（営業部）", "accent1"], ["DL：ドメイン ローカル", "DL_FS01_Sales_RW", "accent2"], ["P：アクセス許可", "\\\\FS01\\Sales に変更", "accent5"]].forEach(([t, d, c], i) => {
    D.box(s, ax + i * (bw + g), ay, bw, bh, `${t}\n${d}`, { fill: c, color: "bg1", bold: true, size: 14 });
    if (i < 3) arrow(D, s, ax + i * (bw + g) + bw + 0.03, ay + bh / 2, ax + (i + 1) * (bw + g) - 0.03, ay + bh / 2, { width: 2.25 });
  });
  await D.cards(s, [
    { title: "人の出入りは G で", body: "入社・異動・退職は、部署のグローバル グループのメンバーを変えるだけ", color: "accent1" },
    { title: "資源の許可は DL で", body: "フォルダーには DL だけを付ける。「だれが使えるか」は DL のメンバーを見ればわかる", color: "accent2" },
    { title: "名前で区別する", body: "GG_（グローバル）・DL_（ドメイン ローカル）＋資源名＋権限（RW・RO）など", color: "accent5" },
  ], { x: 0.6, y: 3.55, w: 12.13, h: 2.3, cols: 3, size: 14, titleSize: 16 });
  await D.callout(s, "ユーザーをフォルダーに直接付けると、異動のたびにフォルダーのアクセス許可を触ることになり、すぐに管理できなくなる", { x: 0.6, y: 6.05, w: 12.13, h: 0.75, kind: "warn" });

  s = D.slide("知っておくべき既定のグループ", "AD を作ると自動でできるグループ。とくに管理者のグループは、メンバーを最小限にする");
  D.table(s, [
    ["グループ", "意味", "注意"],
    ["Domain Admins", "ドメインの管理者", "ふだん使うアカウントは入れない。管理者用のアカウントを別に作る"],
    ["Enterprise Admins・Schema Admins", "フォレスト全体・スキーマの管理者", "ふだんは空にしておき、必要なときだけ入れる"],
    ["Domain Users", "すべてのユーザー（自動で入る）", "共有の許可に使うと「全員」になる"],
    ["Domain Computers", "DC 以外のすべてのコンピューター", "GPO の読み取りの許可に使う（MS16-072）"],
    ["Authenticated Users", "サインインしたすべてのアカウント（特別なグループ）", "GPO の既定の適用先。外すときは注意"],
    ["Protected Users", "より強い保護をかけるグループ", "管理者を入れると NTLM などが使えなくなる"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.6, 3.9, 4.63], rowH: 0.66, size: 13, boldFirst: true });

  // ========== 04 ==========
  D.section("04", "グループ ポリシー", "どの GPO が、どの順番で、いつ届くか。ここがわかれば「GPO が効かない」をすぐに調べられる");

  s = D.slide("GPO の中身", "1 つの GPO の中に「コンピューターの構成」と「ユーザーの構成」があり、それぞれ「ポリシー」と「基本設定」がある");
  D.table(s, [
    ["", "ポリシー（Policies）", "基本設定（Preferences）"],
    ["コンピューターの構成", "パスワードのルール、USB 禁止、ファイアウォール、LAPS", "ローカルのユーザーとグループ、レジストリ、サービス"],
    ["ユーザーの構成", "画面ロック、コントロール パネルの禁止、壁紙", "ドライブ マップ、プリンター、ショートカット"],
    ["性質", "強制。ユーザーは変えられない。GPO を外すと元に戻る", "最初の値を配る。項目レベルのターゲットで出し分けできる"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.8, 4.8, 4.53], rowH: 0.85, size: 14, boldFirst: true });
  await D.callout(s, "**コンピューターの構成**はコンピューターが入っている OU、**ユーザーの構成**はユーザーが入っている OU にリンクしたときに効く", { x: 0.6, y: 5.5, w: 12.13, h: 0.85, kind: "point" });

  s = D.slide("適用の順番と優先順位", "ローカル → サイト → ドメイン → OU（上から下へ）の順に処理し、あとから処理したものが勝つ");
  const steps = [["ローカル", "accent3"], ["サイト", "accent3"], ["ドメイン", "accent2"], ["OU=Corp", "accent1"], ["OU=Users", "accent1"], ["OU=Sales", "accent1"]];
  steps.forEach(([t, c], i) => { D.box(s, 0.6 + i * 2.05, 2.0, 1.85, 0.7, t, { fill: c, color: "bg1", bold: true, size: 14 }); if (i < steps.length - 1) arrow(D, s, 0.6 + i * 2.05 + 1.87, 2.35, 0.6 + (i + 1) * 2.05 - 0.02, 2.35, { width: 2 }); });
  label(D, s, 0.6, 2.8, 12.1, "← 弱い（先に処理）　　　　　　　　　　　強い（あとで処理）→", { size: 14, bold: true });
  D.table(s, [
    ["決まり", "内容"],
    ["同じ設定がぶつかったら", "あとから処理した GPO の値が勝つ（下の OU ほど強い）"],
    ["同じ場所に複数の GPO", "リンクの順序 1 がいちばん強い（いちばん最後に処理）"],
    ["ぶつからない設定", "全部足し合わされる"],
    ["確かめ方", "GPMC の「グループ ポリシーの継承」タブ、Get-GPInheritance、PC で gpresult /r"],
  ], { x: 0.6, y: 3.35, w: 12.13, colW: [3.4, 8.73], rowH: 0.62, size: 14, boldFirst: true });

  s = D.slide("継承のブロックと強制", "OU の「継承のブロック」は上からの GPO を止める。ただし、上のリンクで「強制」にした GPO は止められない");
  D.box(s, 0.6, 1.95, 5.6, 0.7, "ドメイン：C_Corp_Security（強制）・C_Corp_PC_Defaults", { fill: "accent2", color: "bg1", bold: true, size: 13 });
  arrow(D, s, 1.8, 2.65, 1.8, 3.5, { width: 2.25, color: "accent2" });
  arrow(D, s, 4.8, 2.65, 4.8, 3.2, { width: 2.25, color: "accent4" });
  D.text(s, "止まる", { x: 4.95, y: 2.75, w: 0.9, h: 0.4, size: 13, color: "accent4", bold: true, margin: 0 });
  D.rect(s, 4.3, 3.2, 1.2, 0.08, { fill: "accent4" });
  D.box(s, 0.6, 3.5, 5.6, 0.7, "OU=Servers（継承のブロック）", { fill: "accent1", color: "bg1", bold: true, size: 14 });
  D.text(s, ["FS01 に届く：C_Corp_Security（強制だから）", "FS01 に届かない：C_Corp_PC_Defaults", "注意：Default Domain Policy も届かなくなる"], { x: 0.6, y: 4.4, w: 5.6, h: 1.6, size: 14 });
  await D.cards(s, [
    { title: "継承のブロック", body: "OU（コンテナー）の設定。上位からの GPO を受け取らない。使いすぎると構成がわかりにくくなる", color: "accent1" },
    { title: "強制（Enforced）", body: "リンクの設定。ブロックを越えて届き、下の OU の GPO にも負けない。全社のセキュリティの GPO に使う", color: "accent4" },
  ], { x: 6.5, y: 1.95, w: 6.23, h: 4.05, cols: 1, size: 14, titleSize: 16 });

  s = D.slide("セキュリティ フィルターと MS16-072", "GPO は既定で Authenticated Users に「適用」される。特定のグループだけに当てるときは、読み取りの許可を忘れない");
  await D.steps(s, [
    { n: "1", t: "絞り込む", d: "セキュリティ フィルターから Authenticated Users を外し、GG_Sales を入れる" },
    { n: "2", t: "落とし穴", d: "2016 年の更新（MS16-072）以降、ユーザーの構成もコンピューター アカウントの権限で読む。コンピューターが読めないと、だれにも届かない" },
    { n: "3", t: "症状", d: "gpresult /r で「フィルター: 拒否 (不明な理由)」と出る" },
    { n: "4", t: "直し方", d: "「委任」タブで Domain Computers（または Authenticated Users）に「読み取り」を付ける" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.9, gap: 0.12, titleW: 1.8 });
  D.code(s, `Set-GPPermission -Name "U_Sales_ScreenLock" -TargetName "Domain Computers" -TargetType Group -PermissionLevel GpoRead`, { x: 0.6, y: 6.05, w: 12.13, h: 0.75, size: 13 });

  s = D.slide("ループバック処理", "ふつうユーザーの設定は「ユーザーの OU」で決まる。共用 PC などで「PC の OU」で決めたいときに使う");
  D.table(s, [
    ["モード", "ユーザーに届くユーザーの構成", "向いている場面"],
    ["なし（既定）", "ユーザーが入っている OU の GPO", "ふつうの社員の PC"],
    ["マージ", "ユーザーの OU の GPO ＋ コンピューターの OU の GPO（コンピューター側が勝つ）", "会議室の PC で、少しだけ制限を足したい"],
    ["置換", "コンピューターの OU の GPO だけ", "受付・工場の共用端末、リモート デスクトップ サーバー"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.2, 6.2, 3.73], rowH: 0.9, size: 14, boldFirst: true });
  await D.callout(s, "設定の場所：コンピューターの構成 ＞ ポリシー ＞ 管理用テンプレート ＞ システム ＞ グループ ポリシー ＞「ユーザー グループ ポリシーのループバック処理モードを構成する」", { x: 0.6, y: 5.6, w: 12.13, h: 0.9, kind: "info" });

  s = D.slide("GPO はいつ届くか", "GPO を変えても、すぐには届かない。届くタイミングを知っておくと「待てばよいのか」がわかる");
  D.table(s, [
    ["タイミング", "届くもの"],
    ["コンピューターの起動", "コンピューターの構成"],
    ["ユーザーのサインイン", "ユーザーの構成"],
    ["バックグラウンドの更新", "約 90 分ごと（＋0〜30 分のずらし）。DC は 5 分ごと"],
    ["gpupdate /force", "すぐに両方を読み直す（その PC で実行）"],
    ["セキュリティの設定", "変更がなくても 16 時間ごとに当て直す"],
    ["サインインや再起動が必要なもの", "フォルダー リダイレクト、ソフトウェアのインストールなど"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [4.0, 8.13], rowH: 0.62, size: 14, boldFirst: true });
  await D.callout(s, "サンドボックスでは時計を進めると、約 90 分後にバックグラウンドの更新が起きる。「次のポリシー更新まで」ボタンで確かめられる", { x: 0.6, y: 6.3, w: 12.13, h: 0.7, kind: "tip" });

  // ========== 05 ==========
  D.section("05", "そのほかの機能", "パスワードのルール、消したものを戻すしくみ、PC の管理者パスワードの管理、管理の委任");

  s = D.slide("パスワードとロックアウトのポリシー", "ドメインのユーザーのルールは、ドメインにリンクした GPO（Default Domain Policy）で決まる");
  D.table(s, [
    ["項目", "既定の値", "設定の例"],
    ["パスワードの履歴", "24 個", "24 個"],
    ["パスワードの有効期間", "42 日", "会社のルールで決める（期限なしにする会社も増えている）"],
    ["パスワードの長さ", "7 文字", "12 文字以上"],
    ["複雑さの要件", "有効", "有効"],
    ["ロックアウトのしきい値", "0 回（ロックしない）", "5 回など"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.6, 3.2, 5.33], rowH: 0.6, size: 14, boldFirst: true });
  await D.cards(s, [
    { title: "OU の GPO では効かない", body: "OU にリンクした GPO のパスワードのルールは、その OU の PC のローカル アカウントにしか効かない", color: "accent4" },
    { title: "例外は FGPP で", body: "管理者だけ長くしたいときは「細かい設定のパスワード ポリシー（FGPP）」をグループに当てる", color: "accent1" },
  ], { x: 0.6, y: 5.6, w: 12.13, h: 1.35, cols: 2, size: 14, titleSize: 15 });

  s = D.slide("AD のごみ箱", "有効にしておくと、消したユーザーやグループを、所属グループなどの情報ごと元に戻せる");
  D.table(s, [
    ["", "ごみ箱が無効（既定）", "ごみ箱が有効"],
    ["消したオブジェクト", "ほとんどの属性が消えた「廃棄済み」になる", "属性を残したまま「削除済み」になる"],
    ["戻したとき", "所属グループなどが戻らない", "所属グループ・パスワードなども戻る"],
    ["戻し方", "バックアップからの復元が必要なことが多い", "Restore-ADObject で戻せる"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.8, 4.6, 4.73], rowH: 0.75, size: 14, boldFirst: true });
  D.code(s, `Enable-ADOptionalFeature -Identity 'Recycle Bin Feature' -Scope ForestOrConfigurationSet -Target corp.example.com
Get-ADObject -Filter 'SamAccountName -eq "h.sato"' -IncludeDeletedObjects | Restore-ADObject`, { x: 0.6, y: 5.05, w: 12.13, h: 1.25, size: 13, title: "有効にする・戻す" });
  D.text(s, "いちど有効にすると無効には戻せない。削除済みの状態は既定で 180 日保たれる", { x: 0.6, y: 6.45, w: 12.13, h: 0.4, size: 14, color: "accent3", margin: 0 });

  s = D.slide("Windows LAPS", "PC のローカル管理者のパスワードを、PC ごとにランダムに作って定期的に変え、AD に暗号化して保管する");
  await D.flow(s, [
    { t: "スキーマを拡張", d: "フォレストでいちどだけ行う", color: "accent3" },
    { t: "書き込みの権限", d: "PC の OU に、自分のパスワードを書く権限を付ける", color: "accent3" },
    { t: "GPO で設定", d: "保管先 AD・アカウント名・長さ・有効期間", color: "accent1" },
    { t: "PC が自動で変更", d: "パスワードを作って AD に保管。期限が来たら変える", color: "accent2" },
    { t: "必要なときに取り出す", d: "Domain Admins などが AD から読み出す", color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.9, titleSize: 14, size: 13 });
  D.code(s, `Update-LapsADSchema
Set-LapsADComputerSelfPermission -Identity "OU=PCs,OU=Computers,OU=Corp,DC=corp,DC=example,DC=com"
Get-LapsADPassword -Identity PC01 -AsPlainText`, { x: 0.6, y: 4.9, w: 12.13, h: 1.1, size: 13 });
  D.text(s, "Windows Server 2019 以降・Windows 11 などに組み込み（2023 年 4 月の更新から）。従来の Microsoft LAPS は非推奨", { x: 0.6, y: 6.1, w: 12.13, h: 0.4, size: 13, color: "accent3", margin: 0 });

  s = D.slide("管理の委任", "ヘルプデスクに「パスワードのリセットだけ」を任せる、など。Domain Admins を配らずに済む");
  await D.cards(s, [
    { icon: "FaUserShield", title: "OU ごとに任せる", body: "OU に「制御の委任」で、特定のグループに特定の作業だけを許可する", color: "accent1" },
    { icon: "FaKey", title: "よくある委任", body: "パスワードのリセットとロックの解除、PC のドメイン参加、グループのメンバーの変更", color: "accent2" },
    { icon: "FaListCheck", title: "記録を残す", body: "だれに何を任せたかを設計書に書く。グループで任せ、人を直接指定しない", color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.2, cols: 3, size: 14, titleSize: 16 });
  await D.callout(s, "ふつうのユーザーでも、既定では 10 台までコンピューターをドメインに参加させられる（ms-DS-MachineAccountQuota）。参加を任せる担当を決めたら、この値を見直す", { x: 0.6, y: 5.3, w: 12.13, h: 0.9, kind: "warn" });

  s = D.slide("まとめ", "DNS で DC を探し、Kerberos で入り、OU とグループで管理し、GPO で設定を配る");
  await D.cards(s, [
    { icon: "FaServer", title: "DC と FSMO", body: "DC は 2 台以上でコピーし合う。5 つの FSMO の持ち主と PDC の時刻を押さえる", color: "accent1" },
    { icon: "FaGlobe", title: "DNS と Kerberos", body: "SRV レコードで DC を探す。時刻が 5 分ずれると失敗。グループの変更はチケットの取り直しで効く", color: "accent2" },
    { icon: "FaSitemap", title: "OU と AGDLP", body: "ユーザーと PC を分けた OU。許可は A → G → DL → P", color: "accent5" },
    { icon: "FaSliders", title: "GPO", body: "LSDOU の順・あとが勝つ。ブロックと強制、フィルターと読み取り、届くタイミング", color: "accent3" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.0, cols: 2, size: 14, titleSize: 17, layout: "row" });
  D.text(s, "次の③では、これらを組み合わせた「現場でよく使われる構成」と、設計で決めることを見る", { x: 0.6, y: 6.1, w: 12.13, h: 0.5, size: 15, color: "accent1", bold: true, margin: 0 });
};
