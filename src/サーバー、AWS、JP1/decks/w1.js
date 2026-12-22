// Windows Server 編 ① Windows Server とは・AD の全体像
const { winMap } = require("./win-common");
const { adTree, arrow, label } = require("./win-draw");

module.exports = async (D) => {
  let s;
  D.titleSlide({
    series: "Windows Server 編 ①",
    title: "Windows Server とは\nActive Directory の全体像",
    subtitle: "Windows Server の役割と版、なぜ会社は Active Directory を使うのか、フォレスト・ドメイン・DC・OU・グループ ポリシーの関係を、はじめての人向けに整理する",
  });

  s = D.slide("このシリーズの全体像", "①で全体像をつかみ、②で概念と機能、③で現場の構成、④で構築の手順、⑤で AD 以外の役割へ進む");
  await winMap(D, s, "w1");

  s = D.slide("この資料で学ぶこと", "会社の PC やサーバーを「まとめて管理する」しくみが Active Directory（AD）。まず全体の地図を持つ");
  await D.steps(s, [
    { n: "01", t: "Windows Server とは", d: "サーバー用の Windows。役割を入れて仕事を決める。版・エディション・サポート期間" },
    { n: "02", t: "なぜ AD を使うのか", d: "ワークグループとの違い。1 つの ID でサインイン、設定とアクセス許可を一元管理" },
    { n: "03", t: "AD の全体像", d: "フォレスト・ドメイン・DC・OU・オブジェクト・DNS・グループ ポリシー（GPO）" },
    { n: "04", t: "クラウドとこれから", d: "Microsoft Entra ID との違いと連携、NTLM の廃止など知っておくべき変化" },
    { n: "05", t: "学び方", d: "このシリーズの進め方、用語集、サンドボックスでの練習" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.82, gap: 0.12, titleW: 2.9 });

  // ========== 01 ==========
  D.section("01", "Windows Server とは", "Windows の「サーバー用」の OS。入れた役割によって、DC にもファイル サーバーにもなる");

  s = D.slide("Windows Server は「役割」を入れて仕事を決める", "同じ OS でも、どの役割（Role）を入れるかで、そのサーバーの仕事が決まる",
    "Windows Server は、PC 用の Windows とよく似た画面を持つサーバー用の OS。インストールしただけでは何の仕事もしないので、サーバー マネージャーや PowerShell で「役割」を入れて仕事を決める。現場でよく使うのは、AD DS（ドメイン コントローラー）、DNS、DHCP、ファイル サーバー、Hyper-V、IIS（Web）、リモート デスクトップなど。");
  await D.cards(s, [
    { icon: "FaSitemap", title: "AD DS", body: "Active Directory ドメイン サービス。社員とコンピューターの台帳と、サインインの確認", color: "accent1" },
    { icon: "FaGlobe", title: "DNS サーバー", body: "名前と IP アドレスの変換。AD は DNS がないと動かない", color: "accent2" },
    { icon: "FaNetworkWired", title: "DHCP サーバー", body: "PC に IP アドレス・ゲートウェイ・DNS を自動で配る", color: "accent5" },
    { icon: "FaFolderOpen", title: "ファイル サーバー", body: "部署ごとの共有フォルダー。アクセス許可は AD のグループで管理", color: "accent2" },
    { icon: "FaServer", title: "Hyper-V", body: "仮想マシンを動かす。サーバー編の仮想化の内容とつながる", color: "accent3" },
    { icon: "FaDesktop", title: "RDS・IIS など", body: "サーバーに入った画面を配る、Web サイトを動かす、など", color: "accent3" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.25, cols: 3, size: 14, titleSize: 17 });
  await D.callout(s, "この資料の中心は **AD DS・DNS・DHCP・ファイル サーバー**。現場で「Windows のサーバー担当」と言えば、まずこの 4 つの役割を扱う", { x: 0.6, y: 6.2, w: 12.13, h: 0.7, kind: "point" });

  s = D.slide("版とサポート期間", "マイクロソフトは版ごとにサポートの終わりを決めている（固定ライフサイクル）。構築するなら最新の版を選ぶ");
  D.table(s, [
    ["版", "提供開始", "メインストリーム サポート終了", "延長サポート終了", "この資料での扱い"],
    ["Windows Server 2025", "2024 年 11 月 1 日", "2029 年 11 月 13 日", "2034 年 11 月 14 日", { t: "**対象の版**（サンドボックスもこれ）", b: true }],
    ["Windows Server 2022", "2021 年 8 月", "2026 年 10 月 13 日（終了）", "2031 年 10 月 14 日", "いま動いている環境で多い"],
    ["Windows Server 2019", "2018 年 11 月", "2024 年 1 月 9 日（終了）", "2029 年 1 月 9 日", "入れかえの計画が必要"],
    ["次の版（Windows Server 2028）", "プレビュー版", "未定", "未定", "2026 年 11 月にプレビュー公開。WSUS などが外れる予定"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.0, 2.0, 2.8, 2.2, 2.13], rowH: 0.62, size: 14 });
  await D.callout(s, "**メインストリーム**は機能の追加と修正、**延長サポート**はセキュリティの修正だけ。延長が終わった版は、脆弱性が見つかっても直らない", { x: 0.6, y: 5.25, w: 12.13, h: 0.8, kind: "warn" });
  D.text(s, "日付はマイクロソフトのライフサイクルのページ（2026 年 12 月に確認）。最新は公式の情報で確かめる", { x: 0.6, y: 6.2, w: 12.13, h: 0.4, size: 13, color: "accent3", margin: 0 });

  s = D.slide("エディションとインストールの種類", "エディションで「使える機能と仮想マシンの数」、インストールの種類で「画面があるかどうか」が変わる");
  D.table(s, [
    ["エディション", "向いている使い方"],
    ["Standard", "物理サーバー、または仮想マシンが少ない環境。DC・ファイル サーバーでよく使う"],
    ["Datacenter", "仮想マシンをたくさん動かす仮想化基盤。機能もいちばん多い"],
    ["Datacenter: Azure Edition", "Azure などで動かす版。ホットパッチ（再起動なしの更新）などが使える"],
    ["Essentials", "小さな会社向け（ユーザーや CPU に上限がある）"],
  ], { x: 0.6, y: 1.85, w: 7.0, colW: [2.6, 4.4], rowH: 0.7, size: 14 });
  await D.cards(s, [
    { title: "デスクトップ エクスペリエンス", body: "画面（GUI）あり。サーバー マネージャーや管理ツールの画面が使える。はじめての構築はこちらがわかりやすい", color: "accent1" },
    { title: "Server Core", body: "画面なし（PowerShell とリモート管理だけ）。入っているものが少ないので、更新が少なく攻撃される場所も減る", color: "accent2" },
  ], { x: 7.85, y: 1.85, w: 4.88, h: 3.6, cols: 1, size: 14, titleSize: 16 });
  await D.callout(s, "ライセンスの数え方（コア数・仮想マシンの数）は契約の条件で変わる。買う前に最新のライセンスの条件を確かめる", { x: 0.6, y: 5.75, w: 12.13, h: 0.75, kind: "info" });

  s = D.slide("Windows Server を管理する道具", "画面でも PowerShell でも同じことができる。現場では「画面で確かめ、PowerShell で正確に繰り返す」");
  await D.cards(s, [
    { icon: "FaTableColumns", title: "サーバー マネージャー", body: "役割の追加、サーバーの状態の確認。ここから各管理ツールを開く", color: "accent1" },
    { icon: "FaTerminal", title: "Windows PowerShell", body: "Install-WindowsFeature・New-ADUser・New-GPO など。手順書をそのまま実行でき、まちがいが減る", color: "accent2" },
    { icon: "FaToolbox", title: "管理ツール（MMC）", body: "AD ユーザーとコンピューター、グループ ポリシーの管理、DNS、DHCP など", color: "accent5" },
    { icon: "FaLaptopCode", title: "RSAT・Windows Admin Center", body: "管理者の PC から、サーバーをネットワーク越しに管理する道具", color: "accent3" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.9, cols: 2, size: 14, titleSize: 17, layout: "row" });
  await D.callout(s, "サンドボックスでは、ターミナル（PowerShell）と「管理ツール」の画面の両方を用意している。画面の操作は、同じ意味の PowerShell のコマンドとして記録される", { x: 0.6, y: 5.95, w: 12.13, h: 0.85, kind: "tip" });

  // ========== 02 ==========
  D.section("02", "なぜ Active Directory を使うのか", "社員が増えると、PC 1 台ずつの管理はすぐに限界になる。AD は「会社の台帳」と「入り口の受付」をまとめたもの");

  s = D.slide("ワークグループとドメインの違い", "AD がない（ワークグループ）と、ユーザーも設定も PC ごとにバラバラ。ドメインにすると 1 か所で管理できる");
  D.table(s, [
    ["", "ワークグループ（AD なし）", "ドメイン（AD あり）"],
    ["ユーザー", "PC ごとに作る。100 台なら 100 回", "AD に 1 回作れば、どの PC にもサインインできる"],
    ["パスワード", "PC ごとにバラバラ。変更も 1 台ずつ", "ドメインで 1 つ。ルール（長さ・期限）も一括で決める"],
    ["設定", "1 台ずつ手で設定", "グループ ポリシーで全台に配る"],
    ["共有フォルダー", "相手の PC のアカウントが必要", "AD のユーザーとグループで許可する"],
    ["退職したとき", "全部の PC からアカウントを消す", "AD のアカウントを無効にするだけ"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.0, 4.9, 5.23], rowH: 0.62, size: 14, boldFirst: true });
  await D.callout(s, "目安として、PC が 10 台を超えるあたりから、ワークグループの管理は手間とまちがいが急に増える", { x: 0.6, y: 5.9, w: 12.13, h: 0.7, kind: "point" });

  s = D.slide("AD でできる 4 つのこと", "「だれか」を確かめ、「何をしてよいか」を決め、「設定を配り」、「台帳として探せる」");
  await D.cards(s, [
    { icon: "FaIdCard", title: "認証（だれか）", body: "サインインのとき、DC がユーザー名とパスワードを確かめる。1 つの ID で社内のいろいろなサービスに入れる（シングル サインオン）", color: "accent1" },
    { icon: "FaKey", title: "認可（何をしてよいか）", body: "フォルダーやプリンターの許可を、ユーザーやグループに付ける。部署が変わったらグループを変えるだけ", color: "accent2" },
    { icon: "FaSliders", title: "一元管理（設定を配る）", body: "グループ ポリシーで、画面ロック・USB 禁止・ドライブの割り当てなどを全台に配る", color: "accent5" },
    { icon: "FaAddressBook", title: "ディレクトリ（台帳）", body: "社員・PC・グループの一覧を持ち、検索できる。ほかのシステムも AD を見て利用者を確かめる", color: "accent3" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.4, cols: 2, size: 14, titleSize: 17 });

  s = D.slide("サインインしたとき、裏で起きていること", "社員が PC にサインインすると、PC は DNS で DC を探し、DC が本人かどうかを確かめて「チケット」を渡す");
  await D.flow(s, [
    { t: "DC を探す", d: "PC が DNS に「corp.example.com の DC はどこ？」と問い合わせる（SRV レコード）", icon: "FaMagnifyingGlass", color: "accent2" },
    { t: "本人を確かめる", d: "DC がユーザー名とパスワードを確かめる（Kerberos という方式）", icon: "FaUserCheck", color: "accent1" },
    { t: "チケットをもらう", d: "所属グループが入った「チケット」を受け取る。以後はパスワードを送らない", icon: "FaTicket", color: "accent5" },
    { t: "設定を受け取る", d: "グループ ポリシーを読み込み、画面ロックやドライブの割り当てが反映される", icon: "FaGear", color: "accent3" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.4, titleSize: 15, size: 14 });
  await D.callout(s, "**DNS が正しくない・時刻がずれている・DC が止まっている**の 3 つが、サインインの問題のよくある原因。④の障害対応でもう一度出てくる", { x: 0.6, y: 5.5, w: 12.13, h: 0.85, kind: "warn" });

  // ========== 03 ==========
  D.section("03", "AD の全体像（用語）", "フォレスト・ドメイン・DC・OU・オブジェクト・DNS・GPO。ここの用語がわかれば、②以降が読める");

  s = D.slide("フォレスト・ドメイン・OU・オブジェクト", "大きい順に「フォレスト ＞ ドメイン ＞ OU ＞ オブジェクト」。多くの会社は 1 フォレスト・1 ドメイン");
  adTree(D, s, 0.6, 1.85, { w: 6.6, h: 4.75 });
  D.table(s, [
    ["用語", "意味"],
    ["フォレスト", "AD のいちばん大きな単位。信頼とセキュリティの境界"],
    ["ドメイン", "同じ台帳とパスワードのルールを使う範囲。名前は corp.example.com のような DNS の名前"],
    ["OU（組織単位）", "ドメインの中のフォルダー。GPO を当てたり、管理を任せたりする単位"],
    ["オブジェクト", "ユーザー・グループ・コンピューターなど、台帳の 1 件 1 件"],
  ], { x: 7.45, y: 1.85, w: 5.28, colW: [1.7, 3.58], rowH: 0.9, size: 13 });

  s = D.slide("ドメイン コントローラー（DC）", "AD の台帳（データベース）を持ち、サインインを確かめるサーバー。2 台以上置いて、同じ内容をコピーし合う");
  await D.cards(s, [
    { title: "台帳を持つ", body: "ユーザー・グループ・コンピューターの情報を NTDS.dit というデータベースに持つ", color: "accent1", icon: "FaDatabase" },
    { title: "サインインを確かめる", body: "Kerberos の窓口（KDC）として、本人の確認とチケットの発行をする", color: "accent2", icon: "FaShieldHalved" },
    { title: "コピーし合う", body: "どの DC で変更しても、ほかの DC に自動でコピーされる（マルチマスターのレプリケーション）", color: "accent5", icon: "FaArrowsRotate" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.8, cols: 3, size: 14, titleSize: 16 });
  D.box(s, 1.6, 5.05, 3.4, 0.9, "DC01\n10.30.10.11", { fill: "accent1", color: "bg1", bold: true, size: 15 });
  D.box(s, 8.3, 5.05, 3.4, 0.9, "DC02\n10.30.10.12", { fill: "accent1", color: "bg1", bold: true, size: 15 });
  arrow(D, s, 5.1, 5.5, 8.2, 5.5, { both: true, width: 2.5, color: "accent2" });
  label(D, s, 5.1, 5.1, 3.1, "レプリケーション", { bold: true, color: "accent2", size: 14 });
  label(D, s, 1.6, 6.1, 10.1, "どちらかが止まっても、もう片方の DC でサインインできる", { size: 14 });

  s = D.slide("DNS は AD の土台", "PC は DNS で DC を探す。DNS の設定がまちがっていると、AD はまったく使えない");
  D.code(s, `PS C:\\> Resolve-DnsName -Type SRV _ldap._tcp.dc._msdcs.corp.example.com

Name                                  Type TTL Section NameTarget            Port
----                                  ---- --- ------- ----------            ----
_ldap._tcp.dc._msdcs.corp.example.com SRV  600 Answer  dc01.corp.example.com 389
_ldap._tcp.dc._msdcs.corp.example.com SRV  600 Answer  dc02.corp.example.com 389`, { x: 0.6, y: 1.85, w: 12.13, h: 2.3, size: 13, title: "DC を探すための SRV レコード（DC が自動で DNS に登録する）" });
  await D.cards(s, [
    { title: "PC の DNS は DC を向ける", body: "社外の DNS（8.8.8.8 など）を PC に設定すると、DC が見つからない", color: "accent4" },
    { title: "AD 統合 DNS", body: "DNS のデータも AD に入り、DC どうしで自動でコピーされる", color: "accent2" },
    { title: "社外の名前はフォワーダー", body: "社外の名前は、上位の DNS に問い合わせを回して引く", color: "accent1" },
  ], { x: 0.6, y: 4.4, w: 12.13, h: 2.2, cols: 3, size: 14, titleSize: 16 });

  s = D.slide("グループ ポリシー（GPO）", "設定の「配布パッケージ」。OU などにリンクすると、その中のユーザーやコンピューターに届く");
  await D.flow(s, [
    { t: "ローカル", d: "PC 自身のポリシー（いちばん弱い）", color: "accent3" },
    { t: "サイト", d: "ネットワークの場所に当てる", color: "accent3" },
    { t: "ドメイン", d: "全社に当てる（Default Domain Policy など）", color: "accent2" },
    { t: "OU", d: "部署・種類ごとに当てる。下の OU ほど強い", color: "accent1" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.55, titleSize: 16, size: 14 });
  D.text(s, "適用の順番（頭文字をとって LSDOU）。あとから適用したものが勝つ", { x: 0.6, y: 4.5, w: 12.13, h: 0.4, size: 15, bold: true, color: "accent1", margin: 0 });
  D.table(s, [
    ["GPO の 2 つの面", "中身の例", "届く相手"],
    ["コンピューターの構成", "USB メモリの禁止、ファイアウォール、LAPS、パスワードのルール", "その OU に入っているコンピューター"],
    ["ユーザーの構成", "画面ロック、コントロール パネルの禁止、ドライブの割り当て", "その OU に入っているユーザー"],
  ], { x: 0.6, y: 5.0, w: 12.13, colW: [2.8, 5.8, 3.53], rowH: 0.55, size: 14 });

  s = D.slide("AD に入っているオブジェクト", "ユーザー・グループ・コンピューターの 3 つを押さえれば、まずは十分");
  D.table(s, [
    ["オブジェクト", "何を表すか", "例", "大事な点"],
    ["ユーザー", "社員 1 人", "t.yamada（山田 太郎）", "ログオン名・パスワード・所属グループ。退職したら無効に"],
    ["グループ", "人や PC のまとまり", "GG_Sales（営業部）", "アクセス許可はグループに付ける"],
    ["コンピューター", "ドメインに参加した PC・サーバー", "PC01、FS01", "参加すると AD にアカウントができ、GPO を受け取る"],
    ["OU", "オブジェクトを入れるフォルダー", "OU=Sales", "GPO のリンク先・管理を任せる単位"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.1, 2.8, 2.6, 4.63], rowH: 0.82, size: 14, boldFirst: true });
  await D.callout(s, "ユーザーとコンピューターは、どちらも「アカウント」を持つ。コンピューターもドメインにサインインしていて、パスワードを自動で変えている", { x: 0.6, y: 6.0, w: 12.13, h: 0.75, kind: "info" });

  // ========== 04 ==========
  D.section("04", "クラウドとこれから", "Microsoft Entra ID（旧 Azure AD）との違いと、Windows のセキュリティの変化を知っておく");

  s = D.slide("Active Directory と Microsoft Entra ID", "名前は似ているが別もの。現場では両方を「同期」してつなぐハイブリッド構成が多い");
  D.table(s, [
    ["", "Active Directory（AD DS）", "Microsoft Entra ID"],
    ["置き場所", "社内の DC（オンプレミス）", "マイクロソフトのクラウド"],
    ["主な用途", "社内の PC・サーバー・ファイル共有へのサインイン", "Microsoft 365 や SaaS へのサインイン"],
    ["しくみ", "Kerberos・LDAP・グループ ポリシー", "OAuth・SAML・OpenID Connect・Intune"],
    ["構造", "フォレスト・ドメイン・OU", "テナント（OU はない）"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.0, 5.0, 5.13], rowH: 0.62, size: 14, boldFirst: true });
  await D.callout(s, "社内の AD のユーザーをクラウドに同期する道具は、**Entra Connect Sync** から **Entra Cloud Sync** への移行が進んでいる（③で詳しく）", { x: 0.6, y: 5.25, w: 12.13, h: 0.85, kind: "info" });

  s = D.slide("知っておくべき変化", "古くて弱いしくみは、少しずつ使えなくなっている。新しく作るときは最初から新しいやり方にする");
  await D.cards(s, [
    { title: "NTLM の段階的な廃止", body: "NTLMv1 は Windows Server 2025 で削除。NTLM は次の大きな版で既定で無効になる予定。Kerberos を使える構成にする", color: "accent4" },
    { title: "SMB 署名が必須に", body: "Windows 11 24H2 は送受信、Windows Server 2025 は送信で SMB 署名が既定で必須。古い NAS などに注意", color: "accent5" },
    { title: "WSUS は非推奨", body: "2024 年 9 月に非推奨。2025 では使えるが、次の版で外れる予定。更新の配り方を考え直す", color: "accent5" },
    { title: "Windows LAPS が標準", body: "PC のローカル管理者のパスワードを AD で管理する機能が Windows に組み込まれた（従来の LAPS は非推奨）", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.4, cols: 2, size: 14, titleSize: 17 });

  // ========== 05 ==========
  D.section("05", "学び方", "資料で地図を持ち、サンドボックスで手を動かし、最後は本物の評価環境で確かめる");

  s = D.slide("このシリーズとサンドボックスの使い方", "資料の章と、サンドボックスのミッションは対応している。読んだら、すぐに手を動かす");
  D.table(s, [
    ["資料", "サンドボックスのミッション", "やること"],
    ["② 概念と機能", "A・B（準備・フォレストと DC）", "名前と IP を決め、AD DS を入れ、フォレストを作り、DC を 2 台にする"],
    ["② 概念と機能", "C・D（DNS と DHCP・OU とグループ）", "逆引きゾーン、DHCP、OU、ユーザー、AGDLP のグループ"],
    ["③ 現場の構成", "E・F・G（参加・ファイル サーバー・GPO）", "PC の参加、共有フォルダー、GPO の作成とリンク、LAPS"],
    ["④ 構築と運用", "H・I（運用・障害対応）", "毎日の点検、バックアップ、ロックアウト、DNS の設定ミス、信頼関係、レプリケーション"],
    ["⑤ AD 以外の役割", "J・K・L・M（ファイル・更新と証明書・仮想化・認証）", "DFS・FSRM・シャドウ コピー・印刷・WSUS・証明書・IIS・Hyper-V・DHCP の冗長化・RDP・NPS・UPN"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.3, 4.0, 5.83], rowH: 0.64, size: 14 });
  await D.callout(s, "本物を触るときは、マイクロソフトの評価版（Evaluation Center）を仮想マシン（Hyper-V など）に入れると、一定の期間は無料で試せる", { x: 0.6, y: 5.95, w: 12.13, h: 0.8, kind: "tip" });

  s = D.slide("用語集", "この資料で出てきた言葉。迷ったらここに戻る");
  D.table(s, [
    ["用語", "ひとことで"],
    ["AD DS", "Active Directory ドメイン サービス。社内の台帳とサインインのしくみ"],
    ["DC", "ドメイン コントローラー。AD の台帳を持ち、サインインを確かめるサーバー"],
    ["フォレスト / ドメイン", "AD のいちばん大きな単位 / 同じ台帳とルールの範囲"],
    ["OU", "組織単位。オブジェクトを入れるフォルダー。GPO のリンク先"],
    ["GPO", "グループ ポリシー オブジェクト。設定の配布パッケージ"],
    ["Kerberos", "AD のサインインのしくみ。チケットを使う。時刻のずれに弱い"],
    ["SRV レコード", "DNS のレコードの種類。DC の場所を知らせる"],
    ["Entra ID", "マイクロソフトのクラウドの ID 基盤（旧 Azure AD）"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.0, 9.13], rowH: 0.52, size: 14, boldFirst: true });

  s = D.slide("まとめ", "Windows Server は役割で仕事が決まり、AD は会社の台帳と受付をまとめたもの");
  await D.cards(s, [
    { icon: "FaServer", title: "Windows Server", body: "役割（AD DS・DNS・DHCP・ファイル）を入れて使う。いま作るなら Windows Server 2025", color: "accent1" },
    { icon: "FaSitemap", title: "AD の構造", body: "フォレスト ＞ ドメイン ＞ OU ＞ オブジェクト。DC は 2 台以上でコピーし合う", color: "accent2" },
    { icon: "FaGlobe", title: "DNS が土台", body: "PC は DNS で DC を探す。PC の DNS は必ず DC に向ける", color: "accent5" },
    { icon: "FaSliders", title: "GPO で配る", body: "設定は LSDOU の順に当たり、あとのものが勝つ。コンピューターとユーザーの 2 面がある", color: "accent3" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.0, cols: 2, size: 14, titleSize: 17, layout: "row" });
  D.text(s, "次の②では、DC と FSMO、Kerberos、OU とグループ（AGDLP）、グループ ポリシーの適用のしくみを詳しく見る", { x: 0.6, y: 6.1, w: 12.13, h: 0.5, size: 15, color: "accent1", bold: true, margin: 0 });
};
