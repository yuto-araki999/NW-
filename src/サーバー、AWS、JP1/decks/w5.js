// Windows Server 編 ⑤ AD 以外の役割と機能
const { winMap } = require("./win-common");
const { host, arrow, label } = require("./win-draw");

module.exports = async (D) => {
  let s;
  const C = (t, o) => D.code(s, t, { x: o.x || 0.6, y: o.y || 1.85, w: o.w || 12.13, h: o.h, size: o.size || 13, title: o.title });
  D.titleSlide({
    series: "Windows Server 編 ⑤",
    title: "AD 以外の役割と機能",
    subtitle: "ファイル サーバーの発展（DFS・FSRM・シャドウ コピー・印刷）、更新の管理（WSUS）、証明書と Web（AD CS・IIS）、仮想化と冗長化（Hyper-V・クラスター・DHCP・RDS）、認証の連携（NPS・クラウド）",
  });

  s = D.slide("このシリーズの全体像", "⑤では、AD の上で動く「よく使われるほかの役割」をまとめて見る");
  await winMap(D, s, "w5");

  s = D.slide("この資料で学ぶこと", "どの役割も「入れる → 初期構成 → 設定 → GPO で配る → PC で確かめる」の流れは同じ");
  await D.steps(s, [
    { n: "01", t: "役割の地図", d: "現場の Windows Server が受け持つ役割と、演習ラボのサーバー" },
    { n: "02", t: "ファイル サーバーの発展", d: "DFS（名前空間と複製）・FSRM（容量とファイルの種類）・シャドウ コピー・印刷サーバー" },
    { n: "03", t: "更新の管理", d: "WSUS のしくみと設定、これからの選択肢" },
    { n: "04", t: "証明書と Web", d: "AD CS（社内の証明機関）・証明書テンプレートと自動登録・IIS の HTTPS" },
    { n: "05", t: "仮想化・冗長化・リモート", d: "Hyper-V・フェールオーバー クラスター・DHCP フェールオーバー・リモート デスクトップ" },
    { n: "06", t: "認証の連携", d: "NPS（RADIUS）と 802.1X・EAP-TLS、クラウド（Entra ID）との同期の準備" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.72, gap: 0.1, titleW: 3.3 });

  // ========== 01 ==========
  D.section("01", "役割の地図", "AD は土台。その上で、ファイル・印刷・更新・証明書・仮想化・認証の役割が動く");

  s = D.slide("Windows Server の主な役割", "「役割」を入れると、サーバーの仕事が決まる。1 台に複数を入れることも、分けることもできる");
  D.table(s, [
    ["役割", "何をする", "現場の例", "資料"],
    ["AD DS", "社内の台帳とサインイン", "社員のアカウント・グループ ポリシー", "①〜④"],
    ["ファイル サービス（DFS・FSRM）", "共有フォルダーをまとめる・制限する", "部署の共有・容量の管理", "02"],
    ["印刷サービス", "プリンターの共有と配布", "部署の複合機", "02"],
    ["WSUS", "更新プログラムを承認して配る", "月例の更新の管理", "03"],
    ["AD CS（証明書サービス）", "社内で証明書を発行する", "HTTPS・802.1X・VPN", "04"],
    ["Web サーバー（IIS）", "Web サイトを公開する", "社内ポータル・業務アプリ", "04"],
    ["Hyper-V・フェールオーバー クラスタリング", "仮想化と冗長化", "仮想マシンの基盤", "05"],
    ["リモート デスクトップ サービス", "画面を転送して使わせる", "業務アプリの配信", "05"],
    ["NPS（ネットワーク ポリシー サーバー）", "RADIUS サーバー", "有線・無線 LAN の 802.1X、VPN", "06"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [4.0, 3.5, 3.73, 0.9], rowH: 0.46, size: 13, boldFirst: true });

  s = D.slide("演習ラボの構成（サーバーを 5 台に）", "①〜④の DC 2 台とファイル サーバーに、業務サーバー APP01 と Hyper-V ホスト HV01 を足した");
  D.rect(s, 0.6, 2.55, 12.13, 2.0, { fill: "accent1", fillT: 92, round: true, radius: 0.06 });
  D.rect(s, 0.6, 4.75, 12.13, 1.55, { fill: "accent2", fillT: 92, round: true, radius: 0.06 });
  const sw5 = (12.13 - 0.3 - 0.12 * 4) / 5;
  for (let i = 0; i < 5; i++) arrow(D, s, 0.75 + i * (sw5 + 0.12) + sw5 / 2, 2.95, 6.665, 2.3, { arrow: false, width: 1 });
  for (const px of [2.2, 6.9]) arrow(D, s, px + 1.7, 5.15, 6.665, 2.3, { arrow: false, width: 1, dash: "dash" });
  D.box(s, 5.065, 1.75, 3.2, 0.55, "core-sw01（Catalyst 9300）", { fill: "accent3", color: "bg1", bold: true, size: 13 });
  label(D, s, 0.72, 2.6, 4.2, "VLAN10 サーバー 10.30.10.0/24", { align: "left", bold: true, color: "accent1", fill: "bg1" });
  [["DC01 .11", "DC・DNS・DHCP", ["DC", "DHCP"]], ["DC02 .12", "DC・DNS・DHCP", ["DC", "DHCP"]], ["FS01 .21", "ファイル・印刷", ["DFS", "FSRM", "印刷"]], ["APP01 .31", "業務サーバー", ["WSUS", "CA", "IIS", "NPS"]], ["HV01 .41", "物理サーバー", ["Hyper-V"]]].forEach(([n, r, c], i) => host(D, s, 0.75 + i * (sw5 + 0.12), 2.95, sw5, 1.5, n, r, c, { perRow: 2 }));
  label(D, s, 0.72, 4.8, 6.6, "VLAN20 社員 PC 10.30.20.0/24（DHCP は DC01・DC02 の 2 台）", { align: "left", bold: true, color: "accent2", fill: "bg1" });
  host(D, s, 2.2, 5.15, 3.4, 1.0, "PC01（営業部）", "Windows 11・証明書・802.1X", []);
  host(D, s, 6.9, 5.15, 3.4, 1.0, "PC02（経理部）", "Windows 11・証明書", []);
  host(D, s, 10.7, 5.15, 1.85, 1.0, "mfp01", "複合機 .50", []);
  D.text(s, "本番では、証明機関（CA）などは役割ごとにサーバーを分けることが多い。演習では台数を抑えて APP01 にまとめている", { x: 0.6, y: 6.45, w: 12.13, h: 0.45, size: 14, color: "accent3", margin: 0 });

  s = D.slide("役割を入れるときの共通の流れ", "役割を入れただけでは動かないものが多い。「初期構成」と「PC への配り方」までがひとまとまり");
  await D.flow(s, [
    { t: "役割を入れる", d: "Install-WindowsFeature（管理ツールも一緒に）", color: "accent1" },
    { t: "初期構成", d: "WSUS の postinstall、CA の構成、NPS の AD への登録など", color: "accent1" },
    { t: "設定", d: "共有・クォータ・テンプレート・RADIUS クライアント・ポリシー", color: "accent2" },
    { t: "GPO で配る", d: "WSUS の場所・証明書の自動登録・プリンター・802.1X・RDP", color: "accent5" },
    { t: "PC で確かめる", d: "gpupdate /force・gpresult /r・イベント ログ", color: "accent3" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.0, titleSize: 15, size: 13, gap: 0.24 });
  await D.callout(s, "管理ツールは、サーバーに直接サインインして使うより、管理用の PC に **RSAT**（リモート サーバー管理ツール）を入れて使うのが基本。サーバーに入る人と回数を減らせる", { x: 0.6, y: 5.1, w: 12.13, h: 0.9, kind: "tip" });

  // ========== 02 ==========
  D.section("02", "ファイル サーバーの発展", "サーバー名を隠す・容量を守る・自分で戻せる・プリンターを配る");

  s = D.slide("DFS 名前空間：サーバー名の入らないパス", "利用者は \\\\corp.example.com\\Share\\Sales を開く。本当の場所は DC が教えてくれる（紹介）");
  await D.flow(s, [
    { t: "PC が開く", d: "\\\\corp.example.com\\Share\\Sales（サーバー名が入らない）", color: "accent3" },
    { t: "DC が紹介する", d: "AD にある名前空間の情報から「本当の場所は \\\\FS01\\Sales」と返す", color: "accent1" },
    { t: "FS01 につなぐ", d: "あとは、ふつうの共有フォルダーと同じ（共有と NTFS のアクセス許可）", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 7.2, h: 2.9, titleSize: 15, size: 13, gap: 0.26 });
  D.table(s, [
    ["名前空間のフォルダー", "ターゲット"],
    ["\\\\corp.example.com\\Share\\Sales", "\\\\FS01\\Sales"],
    ["\\\\corp.example.com\\Share\\Accounting", "\\\\FS01\\Accounting"],
  ], { x: 8.0, y: 1.85, w: 4.73, colW: [2.75, 1.98], rowH: 0.62, size: 12 });
  await D.callout(s, "ファイル サーバーを入れかえるときは、ターゲットを付けかえるだけ。PC のドライブ割り当て（GPO）やショートカットは直さなくてよい。名前空間は「ドメイン ベース（DomainV2）」で作る", { x: 0.6, y: 5.0, w: 12.13, h: 0.95, kind: "point" });

  s = D.slide("DFS レプリケーション：2 か所に同じフォルダーを置く", "名前空間のターゲットを 2 つにして、それぞれの中身を自動で複製すると、片方が止まっても使える");
  await D.cards(s, [
    { icon: "FaArrowsRotate", title: "何をする", body: "複数のサーバーのフォルダーを、変わった部分だけ自動で複製する", color: "accent1" },
    { icon: "FaBuilding", title: "よくある使い方", body: "本社と支社に同じ資料を置いて近いほうを使う。名前空間のターゲットを 2 つにして冗長化", color: "accent2" },
    { icon: "FaTriangleExclamation", title: "注意", body: "同じファイルを 2 か所で同時に編集すると競合し、あとから保存したほうが残る。バックアップの代わりにはならない", color: "accent4" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.2, cols: 3, size: 14, titleSize: 17 });
  await D.callout(s, "DC の SYSVOL（GPO の中身やログオン スクリプト）も、DFS レプリケーションで DC どうしが複製している。SYSVOL の複製が止まると、DC によって GPO の中身が違う状態になる", { x: 0.6, y: 5.3, w: 12.13, h: 0.95, kind: "info" });

  s = D.slide("FSRM：クォータとファイル スクリーン", "ファイル サーバー リソース マネージャーで、容量の上限と、保存できるファイルの種類を決める");
  D.table(s, [
    ["機能", "何をする", "種類と動き"],
    ["クォータ", "フォルダーごとの容量の上限", "ハード：超えると保存できない（利用者には「ディスクの空き領域が足りない」と見える）／ソフト：記録と通知だけ"],
    ["ファイル スクリーン", "保存できるファイルの種類を制限", "アクティブ：保存させない（イベント ID 8215 が残る）／パッシブ：記録だけ"],
    ["ストレージ レポート", "大きい・古い・重複したファイルの一覧", "定期的な容量の見直しに使う"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.4, 3.4, 6.33], rowH: 0.72, size: 13, boldFirst: true });
  C(`New-FsrmQuota -Path D:\\Share\\Sales -Size 10GB
New-FsrmFileScreen -Path D:\\Share\\Sales -Template "Block Audio and Video Files"
# テンプレートの名前は OS の言語で変わる（日本語版は「オーディオ ファイルとビデオ ファイルのブロック」）`, { y: 4.75, h: 1.05 });
  await D.callout(s, "ファイル スクリーンは拡張子（ファイル名）で判定するので、名前を変えれば通ってしまう。情報漏えいの対策ではなく、容量と運用ルールを守るための機能", { x: 0.6, y: 5.95, w: 12.13, h: 0.85, kind: "warn" });

  s = D.slide("シャドウ コピー：利用者が自分で戻せる", "共有フォルダーのシャドウ コピーを有効にすると、エクスプローラーの「以前のバージョン」から戻せる");
  D.table(s, [
    ["項目", "既定・しくみ"],
    ["スケジュール", "平日の 7:00 と 12:00"],
    ["記憶域", "ボリュームの 10%（ふつうは同じボリューム）"],
    ["最大の数", "1 つのボリュームに 64 個（超えると古いものから消える）"],
    ["単位", "ボリュームごと（フォルダーごとには選べない）"],
    ["戻し方", "利用者がエクスプローラーの「以前のバージョン」から。管理者の手を借りずに済む"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.6, 9.53], rowH: 0.56, size: 14, boldFirst: true });
  await D.callout(s, "**バックアップの代わりにはならない**。同じディスクにあるので、ディスクの故障で一緒に失われる。ランサムウェアは、暗号化の前にシャドウ コピーを消すことが多い。バックアップは別の場所に取る", { x: 0.6, y: 5.45, w: 12.13, h: 1.0, kind: "warn" });

  s = D.slide("印刷サーバーとプリンター ドライバー", "複合機は印刷サーバーで共有し、GPO の基本設定（プリンター）で部署の PC に配る");
  D.table(s, [
    ["時期", "変わったこと"],
    ["2021 年 8 月〜", "PrintNightmare の対策で、一般のユーザーはポイント アンド プリントでドライバーを入れられない（既定で管理者の権限が必要）→ ドライバーは配布ツールで事前に入れておく"],
    ["2026 年 1 月〜", "Windows Update に新しく出るメーカー製（v3・v4）ドライバーは、個別の承認に"],
    ["2026 年 7 月〜", "Windows に入っている IPP クラス ドライバーを優先して選ぶように"],
    ["2027 年 7 月〜（予定）", "Windows Update のメーカー製ドライバーの更新は、セキュリティの修正だけに"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.6, 9.53], rowH: 0.7, size: 13, boldFirst: true });
  await D.callout(s, "いま動いているプリンターがすぐに使えなくなるわけではない。Windows 11 24H2 には、マイクロソフトのドライバーだけで印刷する「Windows 保護印刷モード」（任意）もある。プリンターを入れかえるときは、IPP（Mopria）に対応した機種を選ぶと楽になる", { x: 0.6, y: 5.55, w: 12.13, h: 1.0, kind: "info" });

  // ========== 03 ==========
  D.section("03", "更新の管理（WSUS）", "更新プログラムを 1 回だけダウンロードし、承認したものだけを配る");

  s = D.slide("WSUS のしくみ", "PC は直接 Microsoft Update に行かず、社内の WSUS から承認された更新だけをもらう");
  await D.flow(s, [
    { t: "同期", d: "WSUS が Microsoft Update から一覧と中身を取る（製品と分類を選ぶ）", color: "accent3" },
    { t: "承認", d: "管理者が、コンピューター グループごとに「インストール」を承認", color: "accent1" },
    { t: "配布", d: "PC が GPO で指定された WSUS に問い合わせ、承認済みのものを入れる", color: "accent2" },
    { t: "報告", d: "PC が結果を WSUS に報告。入っていない PC を一覧で探せる", color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.9, titleSize: 15, size: 13, gap: 0.26 });
  await D.callout(s, "PC 側の設定は GPO（コンピューターの構成）の「イントラネットの Microsoft 更新サービスの場所を指定する」と「自動更新を構成する」。WSUS のポートは既定で 8530（HTTP）と 8531（HTTPS）", { x: 0.6, y: 5.0, w: 12.13, h: 0.95, kind: "point" });

  s = D.slide("WSUS の構築と運用", "役割 → インストール後のタスク → 製品と分類 → 同期 → GPO → 承認（ミッション K-2）");
  C(`Install-WindowsFeature UpdateServices -IncludeManagementTools
& "C:\\Program Files\\Update Services\\Tools\\wsusutil.exe" postinstall CONTENT_DIR=D:\\WSUS
# 管理画面で製品（Windows 11 など）と分類（セキュリティ更新プログラム・重要な更新）を選び、同期する
# GPO：WUServer・WUStatusServer = http://app01.corp.example.com:8530、UseWUServer = 1、AUOptions = 4
Get-WsusUpdate -Classification Security -Approval Unapproved |
  Approve-WsusUpdate -Action Install -TargetGroupName "すべてのコンピューター"`, { h: 2.15 });
  D.table(s, [
    ["運用のコツ", "理由"],
    ["テスト用のグループに先に承認し、数日後に全体へ", "更新で業務アプリが動かなくなるのを、少ない台数で先に見つける"],
    ["使わない製品・言語・ドライバーは選ばない", "同期の時間と、更新プログラムを置く容量が大きく変わる"],
    ["定期的にクリーンアップする", "古い・置きかえられた更新が残ると、管理画面も DB も重くなる"],
  ], { x: 0.6, y: 4.2, w: 12.13, colW: [5.2, 6.93], rowH: 0.56, size: 13, boldFirst: true });

  s = D.slide("WSUS のこれから", "すぐに使えなくなるわけではないが、新しく作る環境では代わりの方法も検討する");
  D.table(s, [
    ["時期", "できごと"],
    ["2024 年 9 月", "非推奨を発表。新しい機能は追加しない（今の版では引き続き使える）"],
    ["2025 年 4 月", "ドライバーの同期をやめる予定だったが、利用者の声を受けて続けることに"],
    ["2026 年 11 月", "Windows Server 2028（プレビュー）で WSUS の役割をなくす予定と公表（正式版までに変わる可能性あり）"],
    ["代わりの方法", "PC は Windows Autopatch・Intune、サーバーは Azure Update Manager"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.6, 9.53], rowH: 0.68, size: 14, boldFirst: true });
  await D.callout(s, "Windows Server 2025 に入れた WSUS は、2025 のサポート期間中（延長サポートは 2034 年 11 月まで）使える。インターネットから切り離したネットワークでの更新の管理については、マイクロソフトが今後の情報を出すとしている", { x: 0.6, y: 5.45, w: 12.13, h: 1.0, kind: "info" });

  // ========== 04 ==========
  D.section("04", "証明書と Web（AD CS・IIS）", "社内の証明機関で証明書を発行し、HTTPS や 802.1X に使う");

  s = D.slide("証明書と証明機関のきほん", "証明書は「この公開鍵は、この名前のものです」と、証明機関（CA）が署名した身分証");
  await D.cards(s, [
    { icon: "FaIdCard", title: "証明書", body: "公開鍵と「だれのものか」（サブジェクト・サブジェクト代替名 SAN）に、CA が署名したもの。有効期限がある", color: "accent1" },
    { icon: "FaLink", title: "信頼の連鎖", body: "PC は「信頼されたルート証明機関」に入っている CA が発行した証明書だけを信頼する", color: "accent2" },
    { icon: "FaScrewdriverWrench", title: "使い道", body: "社内サイトの HTTPS、有線・無線 LAN の 802.1X（EAP-TLS）、VPN、メールの署名と暗号化", color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.2, cols: 3, size: 14, titleSize: 17 });
  await D.callout(s, "**エンタープライズ CA**は AD と連携した CA。ドメインの PC は、エンタープライズ CA のルート証明書を自動で信頼する（AD に公開され、グループ ポリシーの更新で配られる）", { x: 0.6, y: 5.3, w: 12.13, h: 0.95, kind: "point" });

  s = D.slide("証明書テンプレートと自動登録", "「だれに・どんな証明書を」をテンプレートで決め、GPO の自動登録で PC に配る（ミッション K-3）");
  await D.flow(s, [
    { t: "テンプレートを複製", d: "例：「ワークステーション認証」を複製し、Domain Computers に登録と自動登録を許可", color: "accent1" },
    { t: "CA で発行する", d: "発行する証明書テンプレートに追加（Add-CATemplate）", color: "accent1" },
    { t: "GPO で自動登録", d: "公開キーのポリシー > 証明書サービス クライアント - 自動登録 を有効", color: "accent5" },
    { t: "PC が受け取る", d: "ポリシーの更新のときに、証明書が届く（期限が近づくと自動で更新）", color: "accent2" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 2.9, titleSize: 15, size: 13, gap: 0.26 });
  C(`Install-WindowsFeature ADCS-Cert-Authority -IncludeManagementTools
Install-AdcsCertificationAuthority -CAType EnterpriseRootCA -CACommonName "CORP-CA" -KeyLength 2048 -HashAlgorithmName SHA256 -ValidityPeriod Years -ValidityPeriodUnits 10`, { y: 5.0, h: 0.95, size: 12 });
  await D.callout(s, "PC では certutil -pulse で自動登録をすぐに試せる。届いた証明書は certlm.msc（ローカル コンピューターの証明書）の「個人」で確かめる", { x: 0.6, y: 6.1, w: 12.13, h: 0.7, kind: "tip" });

  s = D.slide("CA の階層と、テンプレートの危険", "CA は会社のすべての信頼の土台。作り方と、テンプレートの権限に気をつける");
  D.table(s, [
    ["構成", "中身", "向いている場面"],
    ["1 階層", "ルート CA がそのまま証明書を発行する。ルート CA は常にオンライン", "小さな環境・検証（この演習）"],
    ["2 階層", "ルート CA はふだん電源を切って保管（オフライン）し、発行は下位 CA が行う。下位 CA が乗っ取られても、ルートから失効できる", "本番でおすすめ"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [1.8, 7.3, 3.03], rowH: 0.8, size: 14, boldFirst: true });
  await D.callout(s, "テンプレートの権限を広げすぎると危険。例：「要求でサブジェクト名を指定できる」かつ「サインインの認証に使える」テンプレートを、一般のユーザーが登録できると、管理者になりすます証明書を取られる（ESC1 などの攻撃手法）。既定のテンプレートは直接変えず、複製して必要なグループにだけ許可する", { x: 0.6, y: 4.5, w: 12.13, h: 1.35, kind: "warn" });
  D.text(s, "CA のサーバーは DC と同じくらい大事（ティア 0）。管理者を絞り、バックアップ（CA の鍵と DB）を取っておく", { x: 0.6, y: 6.05, w: 12.13, h: 0.45, size: 14, color: "accent3", margin: 0 });

  s = D.slide("IIS の社内サイトを HTTPS にする", "DNS の名前 → 証明書 → IIS のバインド の順（ミッション K-4）");
  C(`Add-DnsServerResourceRecordCName -ZoneName corp.example.com -Name intra -HostNameAlias app01.corp.example.com
$c = Get-Certificate -Template "CORP-WebServer" -DnsName intra.corp.example.com -SubjectName "CN=intra.corp.example.com" -CertStoreLocation Cert:\\LocalMachine\\My
New-IISSiteBinding -Name "Default Web Site" -BindingInformation "*:443:intra.corp.example.com" -Protocol https -CertificateThumbPrint $c.Certificate.Thumbprint -CertStoreLocation "Cert:\\LocalMachine\\My" -SslFlag Sni`, { h: 1.55, size: 12 });
  D.table(s, [
    ["つまずきやすいところ", "対策"],
    ["証明書の名前", "ブラウザーは CN ではなくサブジェクト代替名（SAN）を見る。利用者が打つ名前をすべて SAN に入れる"],
    ["テンプレートの権限", "LocalMachine への登録は、サーバーのコンピューター アカウントで行われる。Web サーバー用のテンプレートを複製し、Web サーバーのグループに「登録」を許可する"],
    ["グループの変更", "コンピューターのチケットを取り直すまで効かない（klist -li 0x3e7 purge か再起動）"],
  ], { x: 0.6, y: 3.6, w: 12.13, colW: [2.6, 9.53], rowH: 0.7, size: 13, boldFirst: true });

  // ========== 05 ==========
  D.section("05", "仮想化・冗長化・リモート接続", "1 台に複数の VM、止まっても動き続ける構成、離れた場所からの操作");

  s = D.slide("Hyper-V のきほん", "Windows Server に入っている仮想化の役割。物理サーバー（ホスト）の上で仮想マシン（VM）を動かす");
  D.table(s, [
    ["項目", "選択肢と意味"],
    ["仮想スイッチ", "外部：物理 NIC につながり、外のネットワークと通信できる／内部：ホストと VM の間だけ／プライベート：VM どうしだけ"],
    ["VM の世代", "第 2 世代（UEFI・セキュア ブート）が基本。New-VM は -Generation を付けないと第 1 世代になる"],
    ["チェックポイント", "運用チェックポイント（既定。ゲストの VSS で整合性をとる）と標準。変更の前に戻るためのもので、バックアップではない"],
    ["VLAN", "VM の NIC に VLAN ID を付ける（Set-VMNetworkAdapterVlan）。ホストがつながる Catalyst のポートはトランクにする"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.4, 9.73], rowH: 0.78, size: 13, boldFirst: true });
  await D.callout(s, "DC の VM は、チェックポイントから戻さない（AD の複製の情報がずれて、問題が起きることがある）。戻すときは AD を考えたバックアップから", { x: 0.6, y: 5.95, w: 12.13, h: 0.8, kind: "warn" });

  s = D.slide("Hyper-V の構築例（HV01）", "役割 → 再起動 → 外部仮想スイッチ → VM → VLAN → 起動 → チェックポイント（ミッション L-1）");
  C(`Install-WindowsFeature Hyper-V -IncludeManagementTools -Restart
New-VMSwitch -Name "vSwitch-LAN" -NetAdapterName Ethernet -AllowManagementOS $true
New-VM -Name WEB01 -Generation 2 -MemoryStartupBytes 4GB -NewVHDPath D:\\VM\\WEB01\\WEB01.vhdx -NewVHDSizeBytes 60GB -SwitchName vSwitch-LAN -Path D:\\VM
Set-VMProcessor -VMName WEB01 -Count 2
Set-VMNetworkAdapterVlan -VMName WEB01 -Access -VlanId 10
Start-VM -Name WEB01
Checkpoint-VM -Name WEB01 -SnapshotName "OS インストール直後"`, { h: 2.6, size: 12 });
  C(`interface GigabitEthernet1/0/24
 description HV01
 switchport mode trunk
 switchport trunk allowed vlan 10,20`, { y: 4.65, w: 5.6, h: 1.55, size: 12, title: "core-sw01 の HV01 のポート" });
  await D.callout(s, "Hyper-V は物理サーバーに入れる。DC01 などはそれ自体が VM なので、入れようとすると「プロセッサに必要な仮想化機能がありません」で失敗する（入れ子の仮想化を設定した場合を除く）", { x: 6.4, y: 4.65, w: 6.33, h: 1.55, kind: "info" });

  s = D.slide("フェールオーバー クラスター", "2 台以上のサーバー（ノード）で役割や VM を受け持ち、1 台が止まったら別のノードで動かし直す");
  await D.cards(s, [
    { icon: "FaServer", title: "ノード", body: "同じ役割を受け持つ 2 台以上のサーバー（ふつうはドメインに参加）", color: "accent1" },
    { icon: "FaHardDrive", title: "共有ストレージ", body: "iSCSI など。CSV（クラスターの共有ボリューム）で全ノードから使う", color: "accent2" },
    { icon: "FaScaleBalanced", title: "クォーラム（監視）", body: "分断したときに、どちらが動き続けるかを決める投票。監視（ディスク・共有・クラウド）を足す", color: "accent5" },
    { icon: "FaRightLeft", title: "ライブ マイグレーション", body: "動いたまま VM を別のノードへ移す（ホストの保守に使う）", color: "accent3" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 3.8, cols: 2, size: 14, titleSize: 16 });
  await D.callout(s, "お題集のお題 126（Windows フェイルオーバークラスタ）で、統合サンドボックスを使って iSCSI の共有ディスクでクラスターを作れる。作る前に Test-Cluster で検証する", { x: 0.6, y: 5.85, w: 12.13, h: 0.85, kind: "tip" });

  s = D.slide("DHCP フェールオーバー", "2 台の DHCP サーバーでリースの情報を共有し、片方が止まっても IP を配れる（ミッション L-2）");
  D.table(s, [
    ["モード", "動き", "向いている場面"],
    ["負荷分散", "2 台で決めた割合（例 50:50）ずつ配る", "同じ拠点の 2 台"],
    ["ホット スタンバイ", "片方がふだん配り、もう片方は予備（既定でアドレスの 5% を確保）", "支社のサーバーの予備を本社に置く"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.4, 6.0, 3.73], rowH: 0.66, size: 14, boldFirst: true });
  C(`Add-DhcpServerv4Failover -Name "DC01-DC02" -PartnerServer dc02.corp.example.com -ScopeId 10.30.20.0 -LoadBalancePercent 50 -SharedSecret "Dhcp-Fo#2026"
Get-DhcpServerv4Failover`, { y: 4.0, h: 1.0, size: 12 });
  await D.callout(s, "スイッチの ip helper-address には、DHCP サーバーを 2 台とも入れておく（片方だけだと、そのサーバーが止まったときに要求が届かない）。パートナーの DHCP も AD で承認しておく", { x: 0.6, y: 5.2, w: 12.13, h: 0.95, kind: "point" });

  s = D.slide("リモート デスクトップ：管理用と RDS", "同じ「リモート デスクトップ」でも、管理者が使うものと、社員にデスクトップを配るものは別物");
  D.table(s, [
    ["種類", "中身", "気をつけること"],
    ["管理用のリモート デスクトップ", "管理者がサーバーを操作する。同時に 2 セッションまで、RDS CAL は不要。初期状態では無効", "入れる人を GPO で絞る（Remote Desktop Users に運用担当のグループだけ）・NLA を必須にする（ミッション L-3）"],
    ["リモート デスクトップ サービス（RDS）", "社員がサーバーの上のデスクトップやアプリを使う（セッション ホスト・接続ブローカー・Web アクセス・ゲートウェイ・ライセンス）", "ユーザーごとかデバイスごとに RDS CAL が必要。ライセンス サーバーなしで使えるのは 120 日の猶予期間だけ"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.9, 4.8, 4.43], rowH: 1.05, size: 13, boldFirst: true });
  await D.callout(s, "3389 番をインターネットに直接開けない。外から使うときは RD ゲートウェイや VPN を通す。運用担当を Domain Admins にしない（最小権限）", { x: 0.6, y: 5.25, w: 12.13, h: 0.85, kind: "warn" });

  // ========== 06 ==========
  D.section("06", "認証の連携（NPS・クラウド）", "スイッチの 802.1X を AD で判定する。クラウドと同じアカウントを使う準備");

  s = D.slide("802.1X の登場人物", "PC がポートにつながると、スイッチが RADIUS サーバー（NPS）に「通してよいか」を聞く");
  await D.steps(s, [
    { n: "1", t: "サプリカント", d: "PC（Windows 11）。証明書を出す", color: "accent3" },
    { n: "2", t: "オーセンティケーター", d: "Catalyst（core-sw01）。認証が済むまでポートを閉じる", color: "accent1" },
    { n: "3", t: "RADIUS サーバー", d: "NPS（APP01）。ネットワーク ポリシーで判定する", color: "accent2" },
    { n: "4", t: "AD と CA", d: "アカウントとグループ・証明書の発行", color: "accent5" },
  ], { x: 0.6, y: 1.85, w: 6.9, rowH: 0.72, gap: 0.11, titleW: 2.35, titleSize: 14, size: 13 });
  C(`aaa new-model
radius server NPS01
 address ipv4 10.30.10.31 auth-port 1812 acct-port 1813
 key Radius-Lab#2026
aaa authentication dot1x default group radius
dot1x system-auth-control
interface GigabitEthernet1/0/11
 switchport access vlan 20
 authentication port-control auto
 dot1x pae authenticator`, { x: 7.7, y: 1.85, w: 5.03, h: 3.2, size: 12, title: "core-sw01（設定済み）" });
  D.text(s, "IOS XE の古い書き方（IBNS 1.0）の例。新しい IBNS 2.0 では access-session と policy-map で書く。共有シークレットは NPS の RADIUS クライアントと同じ値にする", { x: 0.6, y: 5.25, w: 12.13, h: 0.7, size: 14, color: "accent3", margin: 0 });

  s = D.slide("NPS の設定の流れ", "上から順に。どれか 1 つ抜けると、認証は失敗する（ミッション M-1）");
  await D.steps(s, [
    { n: "1", t: "入れて AD に登録", d: "Install-WindowsFeature NPAS、管理画面の「Active Directory にサーバーを登録」か netsh ras add registeredserver（RAS and IAS Servers に入る）" },
    { n: "2", t: "RADIUS クライアント", d: "スイッチ・無線 LAN コントローラーの IP と共有シークレット。追加したら Restart-Service IAS" },
    { n: "3", t: "サーバー証明書", d: "社内の CA から NPS 用の証明書を取る（PC が信頼できる CA のもの）" },
    { n: "4", t: "ネットワーク ポリシー", d: "条件（Windows グループ・NAS ポートの種類）と認証方法（EAP-TLS）・アクセスの許可" },
    { n: "5", t: "PC に配る", d: "GPO で有線（IEEE 802.3）・無線（IEEE 802.11）ネットワーク ポリシーを配り、証明書は自動登録で配る" },
  ], { x: 0.6, y: 1.85, w: 12.13, rowH: 0.8, gap: 0.12, titleW: 2.6 });

  s = D.slide("EAP-TLS と PEAP-MSCHAP v2", "パスワードを使う方式は、Windows の変更で使えなくなってきている。証明書の EAP-TLS へ移る");
  D.table(s, [
    ["方式", "何で認証するか", "いまの状況"],
    ["EAP-TLS", "証明書（PC とサーバーの両方）", "マイクロソフトのおすすめ。Credential Guard の影響を受けない"],
    ["PEAP-MSCHAP v2", "ユーザー名とパスワード", "Windows 11 22H2 以降、Credential Guard が有効な PC（Enterprise・Education で条件を満たすもの）ではシングル サインオンができない。2026 年 10 月の更新プログラムで、Credential Guard がない PC でも既定でブロック（BlockNtlmv1SSO）"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.2, 3.0, 6.93], rowH: 0.95, size: 13, boldFirst: true });
  await D.flow(s, [
    { t: "CA を作る", d: "AD CS" },
    { t: "証明書を配る", d: "自動登録" },
    { t: "NPS に EAP-TLS", d: "ポリシーに追加" },
    { t: "PC を切りかえ", d: "GPO" },
    { t: "PEAP を止める", d: "最後に" },
  ], { x: 0.6, y: 4.95, w: 12.13, h: 1.5, titleSize: 14, size: 13, gap: 0.2, titleH: 0.4 });

  s = D.slide("認証に失敗したときの見方", "NPS のイベントの「理由コード」と、スイッチのポートの状態を合わせて見る");
  D.table(s, [
    ["見るところ", "意味"],
    ["NPS のセキュリティ ログ 6272 / 6273", "許可した / 拒否した。6273 の「理由コード」が原因の手がかり"],
    ["理由コード 16", "資格情報の不一致など、認証に失敗した"],
    ["理由コード 22", "EAP の種類を処理できない（PC とネットワーク ポリシーの認証方法が合っていない）"],
    ["理由コード 48", "どのネットワーク ポリシーにも一致しない（グループ・NAS ポートの種類などの条件）"],
    ["System ログ 13", "登録されていない RADIUS クライアント（IP アドレス）からメッセージが届いた"],
    ["スイッチ", "show access-session interface <ポート> details（Authorized か、dot1x の状態）"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [4.0, 8.13], rowH: 0.62, size: 13, boldFirst: true });

  s = D.slide("クラウド（Entra ID）との同期", "社内の AD のアカウントを Microsoft 365 などで使うときは、同期の道具でクラウドにコピーする");
  D.table(s, [
    ["項目", "中身"],
    ["Entra Connect Sync", "社内のサーバーに入れる同期エンジン。機能が多い（これまでの定番）"],
    ["Entra Cloud Sync", "社内には軽いエージェントだけで、同期の処理はクラウドで動く。マイクロソフトは 2026 年 7 月から、Connect Sync からの移行を段階的に進めている（まだ対応していない機能もあるので、比較表で確かめる）"],
    ["事前の準備", "UPN を、メール アドレスと同じ「クラウドで確認済みのドメイン」にそろえる（.local などは使えない）。使っていないアカウントを整理する"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [2.8, 9.33], rowH: 0.78, size: 13, boldFirst: true });
  C(`Set-ADForest -Identity corp.example.com -UPNSuffixes @{Add="example.com"}
Set-ADUser t.yamada -UserPrincipalName t.yamada@example.com
# PC では t.yamada@example.com でもサインインできるようになる`, { y: 5.2, h: 1.3, size: 12, title: "AD 側の準備（ミッション M-2）" });

  // ========== まとめ ==========
  s = D.slide("サンドボックスで練習する", "J〜M の 14 個のミッション。AD・GPO（A〜I）を終えてから進めるとわかりやすい");
  D.table(s, [
    ["グループ", "ミッション", "この資料の章"],
    ["ファイル サーバーの発展", "J-1 DFS 名前空間・J-2 FSRM・J-3 シャドウ コピー・J-4 以前のバージョンから戻す・J-5 印刷サーバー", "02"],
    ["更新・証明書・Web", "K-1 APP01 の準備・K-2 WSUS・K-3 AD CS と自動登録・K-4 IIS の HTTPS", "03・04"],
    ["仮想化・冗長化・リモート接続", "L-1 Hyper-V・L-2 DHCP フェールオーバー・L-3 リモート デスクトップの制限", "05"],
    ["認証の連携", "M-1 NPS と 802.1X（EAP-TLS）・M-2 UPN をそろえる", "06"],
  ], { x: 0.6, y: 1.85, w: 12.13, colW: [3.2, 7.4, 1.53], rowH: 0.78, size: 13, boldFirst: true });
  D.text(s, "統合サンドボックスのお題集にも関連するお題がある（124 WSUS と GPO・125 IIS と AD CS・126 フェイルオーバー クラスター）。サンドボックスの PowerShell と画面は練習用の再現で、本物の出力とは細部が違う。KB 番号などは演習用の架空の値も含む", { x: 0.6, y: 5.85, w: 12.13, h: 0.75, size: 13, color: "accent3", margin: 0 });

  s = D.slide("まとめ", "AD を土台に、役割ごとに「入れる → 初期構成 → 設定 → GPO で配る → 確かめる」");
  await D.cards(s, [
    { icon: "FaFolderOpen", title: "ファイル サーバー", body: "DFS でサーバー名を隠し、FSRM で容量を守り、シャドウ コピーで自分で戻せるように。プリンターは GPO で配る", color: "accent1" },
    { icon: "FaArrowsRotate", title: "更新の管理", body: "WSUS は承認してから配る。非推奨なので、新しい環境では Autopatch・Azure Update Manager も検討", color: "accent2" },
    { icon: "FaCertificate", title: "証明書", body: "エンタープライズ CA とテンプレートと自動登録。テンプレートの権限は絞る", color: "accent5" },
    { icon: "FaNetworkWired", title: "仮想化と認証", body: "Hyper-V・クラスター・DHCP の冗長化。802.1X は NPS と EAP-TLS で", color: "accent3" },
  ], { x: 0.6, y: 1.85, w: 12.13, h: 4.0, cols: 2, size: 14, titleSize: 17, layout: "row" });
  D.text(s, "Windows Server 編はここまで。構築サンドボックスの 48 のミッションで、手を動かして確かめよう", { x: 0.6, y: 6.1, w: 12.13, h: 0.5, size: 15, color: "accent1", bold: true, margin: 0 });
};
