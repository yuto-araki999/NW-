// Windows Server 編 ③ 現場でよく使われる構成
const { winMap } = require("./win-common");
const { lab, arrow, label } = require("./win-draw");

module.exports = async (D) => {
  let s;
  D.titleSlide({
    series: "Windows Server 編 ③",
    title: "現場でよく使われる構成",
    subtitle: "DC 2 台の冗長、DNS と DHCP、部署ごとの共有フォルダー、グループ ポリシーの設計、LAPS とティア モデル、クラウドとの連携まで、社内 IT の定番の形を整理する",
  });

  s = D.slide("このシリーズの全体像", "③では、②のしくみを組み合わせた「よくある形」と、設計で決めることを見る");
  await winMap(D, s, "w3");

  s = D.slide("この資料で学ぶこと", "多くの会社で共通する形を知っておくと、初めての現場でも全体像をすぐにつかめる");
  await D.steps(s, [
    { n: "01", t: "標準的な構成", d: "DC 2 台・ファイル サーバー・社員の PC。設計で決めること、命名規則" },
    { n: "02", t: "DNS と DHCP", d: "AD 統合 DNS、フォワーダー、逆引き、DHCP の冗長とリレー（ip helper-address）" },
    { n: "03", t: "ファイル サーバー", d: "共有と NTFS の 2 段のアクセス許可、AGDLP、便利な機能" },
    { n: "04", t: "グループ ポリシーの設計", d: "GPO の分け方、よく使う GPO、更新プログラムの配り方" },
    { n: "05", t: "セキュリティ", d: "管理者アカウントの分離とティア モデル、LAPS、新しい既定の設定" },
    { n: "06", t: "ハイブリッドと運用", d: "Entra ID との同期、バックアップと復旧、監視の項目" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.72, gap: 0.1, titleW: 3.0 });

  // ========== 01 ==========
  D.section("01", "標準的な構成", "1 拠点・数十〜数百人の会社で多い形。サンドボックスのラボも、この形で作っている");

  s = D.slide("全体の構成図", "サーバーは VLAN10、社員の PC は VLAN20。core-sw01 がルーティングし、PC の DHCP の要求を DC へ中継する");
  lab(D, s, 0.6, 1.9, { w: 12.13 });

  s = D.slide("設計で決めること", "構築の前に、パラメータ シートとして決めて書いておく項目。あとから変えにくいものほど先に決める");
  D.table(s, [
    ["分類", "決めること", "この資料の例"],
    ["ドメイン", "ドメイン名・NetBIOS 名・機能レベル", "corp.example.com・CORP・Windows Server 2025"],
    ["DC", "台数・名前・IP・置き場所・FSMO の持ち主", "DC01（10.30.10.11）・DC02（10.30.10.12）、FSMO は DC01"],
    ["DNS・時刻", "フォワーダー・逆引き・NTP サーバー", "198.51.100.53・10.30.10.0/24 と 10.30.20.0/24・ntp1"],
    ["DHCP", "スコープ・除外・オプション・冗長化", "10.30.20.101〜199、ルーター .1、DNS は DC 2 台"],
    ["OU・名前", "OU の構成・命名規則・グループの作り方", "Corp の下に Users・Computers・Groups・Admins、AGDLP"],
    ["ルール", "パスワード・ロックアウト・GPO の一覧", "12 文字以上・5 回で 30 分ロック、GPO は目的ごと"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [1.9, 4.3, 5.93], rowH: 0.6, size: 14, boldFirst: true });
  await D.callout(s, "④で、この内容をそのまま PowerShell の手順に落とす。サンドボックスのミッションも、この設計で作っている", { x: 0.6, y: 6.2, w: 12.13, h: 0.6, kind: "info" });

  s = D.slide("DC は 2 台以上、DNS はお互いを参照", "DC が 1 台だと、止まったときに全員がサインインできない。DNS の参照の順番にもルールがある");
  await D.cards(s, [
    { icon: "FaServer", title: "2 台以上置く", body: "同じ拠点に最低 2 台。物理と仮想、別のホストや別のラックに分けて、同時に止まらないようにする", color: "accent1" },
    { icon: "FaArrowsRotate", title: "DNS は相互参照", body: "DC01 の DNS は「DC02 → 自分（127.0.0.1）」、DC02 は「DC01 → 自分」。自分だけを見ると起動時に困る", color: "accent2" },
    { icon: "FaCamera", title: "スナップショットに頼らない", body: "DC を古いスナップショットに戻すと AD が壊れることがある。バックアップは「システム状態」で取る", color: "accent4" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.95, cols: 3, size: 14, titleSize: 16 });
  D.table(s, [
    ["", "優先 DNS", "代替 DNS"],
    ["DC01", "10.30.10.12（DC02）", "127.0.0.1（自分）"],
    ["DC02", "10.30.10.11（DC01）", "127.0.0.1（自分）"],
    ["メンバー サーバー・PC", "10.30.10.11", "10.30.10.12"],
  ], { x: 0.6, y: 5.0, w: 12.13, colW: [3.6, 4.27, 4.26], rowH: 0.42, size: 14, boldFirst: true });

  s = D.slide("命名規則の例", "名前を見ただけで「何か」がわかるようにする。決めたら設計書に書き、例外を作らない");
  D.table(s, [
    ["対象", "ルールの例", "例"],
    ["サーバー", "役割 2〜3 文字 ＋ 連番（15 文字以内）", "DC01・DC02・FS01"],
    ["PC", "拠点や用途 ＋ 連番、または資産番号", "PC01・TKY-PC0001"],
    ["ユーザー", "名の頭文字.姓（重なったら数字）", "t.yamada・t.yamada2"],
    ["管理者アカウント", "adm. ＋ ふだんのアカウント名", "adm.tanaka"],
    ["グループ", "GG_（グローバル）・DL_（ドメイン ローカル）＋資源＋権限", "GG_Sales・DL_FS01_Sales_RW"],
    ["GPO", "U_（ユーザー向け）・C_（コンピューター向け）＋目的", "U_Drive_Map・C_PC_Baseline"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.6, 5.4, 4.13], rowH: 0.6, size: 14, boldFirst: true });
  await D.callout(s, "コンピューター名は 15 文字以内（NetBIOS 名の制限）。日本語や記号は使わない", { x: 0.6, y: 6.2, w: 12.13, h: 0.6, kind: "warn" });

  // ========== 02 ==========
  D.section("02", "DNS と DHCP", "DNS は DC に入れて AD と一緒にコピーする。DHCP は DC に入れることが多く、ネットワーク機器のリレーで届ける");

  s = D.slide("DNS の定番の設定", "AD を作ると前方参照ゾーンは自動でできる。現場では、逆引きとフォワーダーを足して完成させる");
  D.table(s, [
    ["設定", "内容", "PowerShell の例"],
    ["AD 統合ゾーン", "DNS のデータも AD に入り、DC どうしでコピーされる。安全な動的更新だけを受け付ける", "（AD を作ると自動）"],
    ["逆引きゾーン", "IP アドレスから名前を引く。nslookup の「UnKnown」がなくなる", "Add-DnsServerPrimaryZone -NetworkId \"10.30.10.0/24\" -ReplicationScope Domain"],
    ["フォワーダー", "社外の名前を、上位の DNS（プロバイダーや社内の外向け DNS）に回す", "Add-DnsServerForwarder -IPAddress 198.51.100.53"],
    ["清掃（スカベンジング）", "使われなくなった古いレコードを自動で消す。有効にするときは期間を慎重に決める", "（GUI か Set-DnsServerScavenging）"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.4, 5.0, 4.73], rowH: 0.85, size: 13, boldFirst: true });
  await D.callout(s, "PC やメンバー サーバーの DNS には、**社外の DNS を入れない**。社外の名前も DC の DNS がフォワーダーで引いてくれる", { x: 0.6, y: 6.15, w: 12.13, h: 0.7, kind: "warn" });

  s = D.slide("DHCP と Catalyst のリレー", "PC と DHCP サーバーが別の VLAN にあるときは、ルーター（L3 スイッチ）が DHCP の要求を中継する");
  D.box(s, 0.6, 2.0, 2.6, 0.9, "PC01（VLAN20）\nDHCP DISCOVER", { fill: "accent2", color: "bg1", bold: true, size: 14 });
  arrow(D, s, 3.3, 2.45, 4.9, 2.45, { width: 2.25 });
  D.box(s, 5.0, 1.85, 3.3, 1.2, "core-sw01\ninterface Vlan20\n ip helper-address 10.30.10.11", { fill: "accent3", color: "bg1", bold: true, size: 13 });
  arrow(D, s, 8.4, 2.45, 10.0, 2.45, { width: 2.25 });
  D.box(s, 10.1, 2.0, 2.63, 0.9, "DC01（VLAN10）\nDHCP サーバー", { fill: "accent1", color: "bg1", bold: true, size: 14 });
  D.table(s, [
    ["項目", "現場の定番"],
    ["置き場所", "DC に入れることが多い（台数を増やさない）。AD で「承認」しないと配らない"],
    ["冗長化", "DHCP フェールオーバー（2 台で同じスコープを分担：負荷分散 か ホット スタンバイ）"],
    ["リレー", "VLAN の SVI に ip helper-address を DHCP サーバーの数だけ書く"],
    ["オプション", "003 ルーター・006 DNS サーバー（DC 2 台）・015 DNS ドメイン名"],
    ["固定にするもの", "サーバー・プリンター・ネットワーク機器は固定 IP か予約"],
  ], { x: 0.6, y: 3.35, w: 12.13, colW: [2.4, 9.73], rowH: 0.58, size: 14, boldFirst: true });

  // ========== 03 ==========
  D.section("03", "ファイル サーバー", "部署ごとの共有フォルダーは、社内 IT でいちばん問い合わせが多い場所。最初の設計で楽になる");

  s = D.slide("共有と NTFS の 2 段のアクセス許可", "ネットワーク越しのアクセスは、共有のアクセス許可と NTFS のアクセス許可の「厳しいほう」が効く");
  D.table(s, [
    ["共有のアクセス許可", "NTFS のアクセス許可", "結果"],
    ["変更", "読み取り", "読み取り（NTFS のほうが厳しい）"],
    ["読み取り", "変更", "読み取り（共有のほうが厳しい）"],
    ["変更", "許可なし", "開けない"],
  ], { x: 0.6, y: 1.85, w: 7.2, colW: [2.3, 2.3, 2.6], rowH: 0.62, size: 14 });
  await D.cards(s, [
    { title: "現場の定番", body: "共有は「Domain Users に変更・Domain Admins にフル」と広めにし、細かい制御は NTFS だけで行う", color: "accent1" },
    { title: "継承に注意", body: "D:\\ などのフォルダーは BUILTIN\\Users が読める・書ける設定を継承している。部署のフォルダーは継承を切る", color: "accent4" },
  ], { x: 8.05, y: 1.85, w: 4.68, h: 4.1, cols: 1, size: 14, titleSize: 16 });
  D.code(s, `icacls D:\\Share\\Sales /inheritance:r /grant "CORP\\Domain Admins:(OI)(CI)F" "SYSTEM:(OI)(CI)F" "CORP\\DL_FS01_Sales_RW:(OI)(CI)M"
New-SmbShare -Name Sales -Path D:\\Share\\Sales -FullAccess "CORP\\Domain Admins" -ChangeAccess "CORP\\Domain Users"`, { x: 0.6, y: 4.6, w: 7.2, h: 1.95, size: 13, title: "サンドボックスと同じ設定" });

  s = D.slide("AGDLP で作るアクセス許可", "部署（G）と資源（DL）を分けるので、異動はグループの入れかえだけ。フォルダーの設定は触らない");
  const rows = [["山田さん・佐藤さん", "GG_Sales", "DL_FS01_Sales_RW", "\\\\FS01\\Sales（変更）"], ["鈴木さん", "GG_Accounting", "DL_FS01_Acct_RW", "\\\\FS01\\Accounting（変更）"]];
  rows.forEach((r, i) => r.forEach((t, k) => { const c = ["accent3", "accent1", "accent2", "accent5"][k]; D.box(s, 0.6 + k * 3.1, 2.0 + i * 1.15, 2.75, 0.85, t, { fill: c, color: "bg1", bold: true, size: 14 }); if (k < 3) arrow(D, s, 0.6 + k * 3.1 + 2.77, 2.42 + i * 1.15, 0.6 + (k + 1) * 3.1 - 0.02, 2.42 + i * 1.15, { width: 2 }); }));
  ["A：アカウント", "G：部署", "DL：資源と権限", "P：フォルダー"].forEach((t, k) => label(D, s, 0.6 + k * 3.1, 1.65, 2.75, t, { bold: true, size: 13 }));
  await D.callout(s, "佐藤さんが経理部に異動 → GG_Sales から外して GG_Accounting に入れるだけ。ただし本人がサインインし直すまで（または klist purge まで）新しい権限は効かない", { x: 0.6, y: 4.5, w: 12.13, h: 0.95, kind: "point" });
  D.text(s, "読み取り専用の部署があれば DL_FS01_Sales_RO を作り、NTFS で「読み取りと実行」を付ける。DL は資源と権限ごとに作る", { x: 0.6, y: 5.65, w: 12.13, h: 0.7, size: 14, color: "accent3", margin: 0 });

  s = D.slide("ファイル サーバーの便利な機能", "Windows Server の標準の機能で、問い合わせを減らせる");
  await D.cards(s, [
    { icon: "FaEyeSlash", title: "アクセス ベースの列挙", body: "開けないフォルダーを一覧に出さない。「見えるのに開けない」という問い合わせが減る（-FolderEnumerationMode AccessBased）", color: "accent1" },
    { icon: "FaClockRotateLeft", title: "シャドウ コピー", body: "定期的にフォルダーの状態を残し、利用者が「以前のバージョン」から自分で戻せる", color: "accent2" },
    { icon: "FaChartPie", title: "クォータ（FSRM）", body: "部署ごとに使える容量の上限を決める。ファイルの種類の制限もできる", color: "accent5" },
    { icon: "FaDiagramProject", title: "DFS 名前空間", body: "\\\\corp.example.com\\share のような共通の名前で、サーバーを入れかえても場所が変わらない", color: "accent3" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.6, cols: 2, size: 14, titleSize: 17 });

  // ========== 04 ==========
  D.section("04", "グループ ポリシーの設計", "GPO は目的ごとに小さく分け、名前で区別し、どこにリンクしたかを一覧にする");

  s = D.slide("GPO の分け方", "1 つの GPO に何でも入れると、影響の範囲がわからなくなる。目的ごとに分け、変更の前にはバックアップする");
  await D.cards(s, [
    { title: "目的ごとに分ける", body: "画面ロック、ドライブ、USB、LAPS などを別々の GPO に。名前を見れば中身がわかる", color: "accent1" },
    { title: "ユーザー向けとコンピューター向けを分ける", body: "U_ と C_ で始め、使わない側は「無効」にする（処理が少し速くなる）", color: "accent2" },
    { title: "既定の GPO はさわりすぎない", body: "Default Domain Policy はパスワード・ロックアウトなどだけ。ほかの設定は新しい GPO で", color: "accent5" },
    { title: "変更の手順を決める", body: "Backup-GPO → テスト用の OU で確認 → 本番の OU にリンク。変更の記録を残す", color: "accent3" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.6, cols: 2, size: 14, titleSize: 16 });

  s = D.slide("よく使う GPO の例", "多くの会社で入れている設定。サンドボックスのミッションでも作る");
  D.table(s, [
    ["GPO", "リンク先", "主な設定"],
    ["Default Domain Policy", "ドメイン", "パスワード 12 文字以上・ロックアウト 5 回"],
    ["U_Standard_Desktop", "OU=Users", "スクリーン セーバー 10 分＋パスワード、コントロール パネルの禁止"],
    ["U_Drive_Map", "OU=Users", "S: → \\\\FS01\\Sales（GG_Sales）、T: → \\\\FS01\\Accounting（GG_Accounting）"],
    ["C_PC_Baseline", "OU=PCs", "USB などリムーバブル記憶域の禁止、ファイアウォール"],
    ["C_PC_LAPS", "OU=PCs", "Windows LAPS：保管先 AD・localadmin・15 文字・30 日"],
    ["C_Corp_Security", "ドメイン（強制）", "ファイアウォールを有効、最後のユーザー名を表示しない"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.0, 2.4, 6.73], rowH: 0.66, size: 14, boldFirst: true });

  s = D.slide("更新プログラムの配り方", "WSUS は 2024 年 9 月に非推奨になった。いまある環境は使い続けられるが、これからの方法を考えておく");
  D.table(s, [
    ["方法", "向いている対象", "ポイント"],
    ["WSUS", "社内の PC・サーバー", "Windows Server 2025 でも使える。次の版（2028）では外れる予定"],
    ["Windows Update for Business・Autopatch（Intune）", "社員の PC", "クラウドから配信の時期や順番を管理する"],
    ["Azure Update Manager", "サーバー（Azure Arc で社内のサーバーも）", "更新の状況の確認と、決まった時間の適用"],
    ["Configuration Manager", "大規模な社内の環境", "ソフトの配布や資産管理もまとめて行う"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [4.0, 3.4, 4.73], rowH: 0.8, size: 14, boldFirst: true });
  await D.callout(s, "どの方法でも、**テスト用のグループに先に当てて、問題がなければ全体へ**という段階を作るのが基本", { x: 0.6, y: 5.95, w: 12.13, h: 0.75, kind: "point" });

  // ========== 05 ==========
  D.section("05", "セキュリティ", "AD は攻撃者がいちばん狙う場所。管理者の権限を守ることが、いちばん効く対策");

  s = D.slide("管理者アカウントの分離とティア モデル", "管理者は、ふだんのアカウントとは別に、守る対象の重さごとに分けたアカウントを使う");
  D.table(s, [
    ["ティア", "守る対象", "使うアカウントの例"],
    ["Tier 0", "DC・AD そのもの・AD CS・Entra Connect", "Domain Admins のメンバー（ふだんは使わない）"],
    ["Tier 1", "業務のサーバー（ファイル サーバーなど）", "サーバー管理用のアカウント"],
    ["Tier 2", "社員の PC", "ヘルプデスク用のアカウント・LAPS"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [1.6, 5.4, 5.13], rowH: 0.7, size: 14, boldFirst: true });
  await D.cards(s, [
    { title: "上のティアのアカウントで下にサインインしない", body: "Domain Admins で社員の PC にサインインすると、その PC から資格情報を盗まれるおそれがある", color: "accent4" },
    { title: "管理は専用の端末から", body: "Tier 0 の管理は、特権アクセス用の端末（PAW）から行う", color: "accent1" },
  ], { x: 0.6, y: 4.95, w: 12.13, h: 1.5, cols: 2, size: 14, titleSize: 15 });
  D.text(s, "マイクロソフトは、従来のティア モデルを発展させた「エンタープライズ アクセス モデル」も示している（出典を参照）", { x: 0.6, y: 6.55, w: 12.13, h: 0.4, size: 13, color: "accent3", margin: 0 });

  s = D.slide("新しい既定の設定と強化の機能", "Windows Server 2025・Windows 11 では、古い方式が使えなくなり、強い設定が既定になっている");
  await D.cards(s, [
    { title: "SMB 署名", body: "Windows 11 24H2 は送受信で必須、Windows Server 2025 は送信で必須。古い NAS や複合機とつながらないことがある", color: "accent5" },
    { title: "NTLM", body: "NTLMv1 は削除。NTLM も次の大きな版で既定で無効になる予定。どこで NTLM が使われているか、ログで調べておく", color: "accent4" },
    { title: "Credential Guard", body: "条件を満たす PC・サーバーでは既定で有効。資格情報を盗まれにくくする", color: "accent2" },
    { title: "Protected Users", body: "管理者を入れると、NTLM や弱い暗号を使えなくなる。サービス用のアカウントは入れない", color: "accent1" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.6, cols: 2, size: 14, titleSize: 16 });

  s = D.slide("Windows LAPS の構成", "PC ごとにローカル管理者のパスワードを変え、AD に暗号化して保管する。ヘルプデスクの作業にも使う");
  D.table(s, [
    ["項目", "設定の例", "理由"],
    ["保管先", "Active Directory", "社内の AD で管理（Entra ID も選べる）"],
    ["管理するアカウント", "localadmin（PC の構築で作るアカウント）", "既定は組み込みの Administrator（無効にしていることが多い）"],
    ["パスワード", "15 文字・30 日ごと", "長く、定期的に変わる"],
    ["読める人", "Domain Admins・ヘルプデスクのグループ", "読める人を絞る（暗号化の設定で指定）"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.6, 4.6, 4.93], rowH: 0.72, size: 14, boldFirst: true });
  await D.callout(s, "PC がドメインに入れなくなったとき（信頼関係の失敗など）、LAPS のパスワードでローカルの管理者としてサインインして直せる（④とミッション I-3）", { x: 0.6, y: 5.6, w: 12.13, h: 0.85, kind: "tip" });

  // ========== 06 ==========
  D.section("06", "ハイブリッドと運用", "クラウドとのつなぎ方、壊れたときの戻し方、毎日見るところ");

  s = D.slide("Entra ID との連携（ハイブリッド ID）", "社内の AD のユーザーを Entra ID に同期すると、同じ ID で Microsoft 365 にもサインインできる");
  D.box(s, 0.6, 2.0, 3.3, 1.0, "社内の AD\ncorp.example.com", { fill: "accent1", color: "bg1", bold: true, size: 15 });
  arrow(D, s, 4.0, 2.5, 8.7, 2.5, { width: 2.5, color: "accent2" });
  label(D, s, 4.0, 2.05, 4.7, "同期（ユーザー・グループ・パスワード ハッシュ）", { bold: true, color: "accent2", size: 13 });
  D.box(s, 8.8, 2.0, 3.93, 1.0, "Microsoft Entra ID\nMicrosoft 365 など", { fill: "accent2", color: "bg1", bold: true, size: 15 });
  D.table(s, [
    ["同期の道具", "しくみ", "これから"],
    ["Entra Connect Sync", "社内のサーバーに入れる同期のソフト", "Cloud Sync への移行が案内されている（2026 年）"],
    ["Entra Cloud Sync", "軽いエージェントを入れ、同期の設定はクラウド側", "新しく作るなら、まずこちらで足りるかを確かめる"],
  ], { x: 0.6, y: 3.4, w: 12.13, colW: [3.0, 4.6, 4.53], rowH: 0.8, size: 14, boldFirst: true });
  await D.callout(s, "UPN（t.yamada@corp.example.com）を、クラウドで使うドメイン名にそろえておくと移行が楽になる。同期のサーバーは Tier 0 として守る", { x: 0.6, y: 5.95, w: 12.13, h: 0.85, kind: "info" });

  s = D.slide("バックアップと復旧", "「何が壊れたら、何で戻すか」を先に決めておく");
  D.table(s, [
    ["壊れたもの", "戻し方", "準備"],
    ["ユーザーやグループを消した", "AD のごみ箱から Restore-ADObject", "ごみ箱を有効にする"],
    ["GPO の設定をまちがえた", "Restore-GPO（Backup-GPO で取ったもの）", "変更の前に Backup-GPO"],
    ["DC 1 台が壊れた", "ほかの DC があれば、作り直して追加する", "DC を 2 台以上。FSMO の持ち主を知っておく"],
    ["AD 全体が壊れた", "システム状態のバックアップから復元（DSRM）", "定期的なシステム状態のバックアップ・DSRM のパスワード"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.4, 4.6, 4.13], rowH: 0.78, size: 14, boldFirst: true });
  await D.callout(s, "バックアップは**廃棄済みの保持期間（既定 180 日）**より古いものから戻さない。古い DC やバックアップを戻すと、消したはずのオブジェクトがよみがえることがある", { x: 0.6, y: 5.95, w: 12.13, h: 0.85, kind: "warn" });

  s = D.slide("毎日・定期的に見るところ", "AD は止まってから気づくと影響が大きい。点検の項目を決めて、毎日同じことを見る");
  D.table(s, [
    ["見るところ", "コマンド・場所", "正常なとき"],
    ["DC の状態", "dcdiag /q", "何も表示されない"],
    ["レプリケーション", "repadmin /replsummary", "失敗が 0"],
    ["大事なサービス", "Get-Service NTDS,DNS,Netlogon,Kdc,ADWS", "すべて Running"],
    ["時刻", "w32tm /query /source（PDC）", "社内の NTP サーバー"],
    ["ロックアウト", "セキュリティ ログ 4740（PDC）・Search-ADAccount -LockedOut", "急に増えていない"],
    ["ディスク・バックアップ", "空き容量・wbadmin get versions", "空きがあり、昨夜の分がある"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.8, 5.6, 3.73], rowH: 0.58, size: 14, boldFirst: true });
  await D.callout(s, "JP1 などの運用管理ツールがあれば、これらのコマンドやイベントの監視を登録しておく（JP1 編とつながる）", { x: 0.6, y: 6.15, w: 12.13, h: 0.65, kind: "tip" });

  s = D.slide("まとめ", "DC は 2 台、DNS は DC、許可は AGDLP、GPO は目的ごと、管理者は分けて守る");
  await D.cards(s, [
    { icon: "FaServer", title: "標準の形", body: "DC 2 台（DNS 相互参照）・ファイル サーバー・PC。設計で決めることを先に書く", color: "accent1" },
    { icon: "FaNetworkWired", title: "DNS と DHCP", body: "逆引きとフォワーダーを足す。DHCP は AD で承認し、ip helper-address で届ける", color: "accent2" },
    { icon: "FaFolderOpen", title: "共有フォルダー", body: "共有は広め、NTFS で制御。継承を切り、DL にだけ許可", color: "accent5" },
    { icon: "FaShieldHalved", title: "守り方", body: "GPO は目的ごと、LAPS、ティア モデル、バックアップと毎日の点検", color: "accent3" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.0, cols: 2, size: 14, titleSize: 17, layout: "row" });
  D.text(s, "次の④では、この構成を実際に作る手順を、PowerShell のコマンドと確認の方法つきで見る", { x: 0.6, y: 6.1, w: 12.13, h: 0.5, size: 15, color: "accent1", bold: true, margin: 0 });
};
