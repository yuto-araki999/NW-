// 各資料の最後に付ける「出典・参考資料」の一覧
// t: 資料の名前 / url: URL / v: 対象の版 / d: 確認した日
// URL は 2026-12-19 に、公式サイトにあることと内容を確かめた。情報は変わるので、使うときは最新を確かめる。

const D = "2026-12-19";
const S = (t, url, v) => ({ t, url, v, d: D });

// ── よく使う資料 ──────────────────────────────
const RHEL_LIFE = S("Red Hat Enterprise Linux のライフサイクル", "https://access.redhat.com/support/policy/updates/errata", "RHEL 8・9・10");
const RHEL9_DOCS = S("RHEL 9 の公式ドキュメント一覧（基本設定・時刻同期など）", "https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9", "RHEL 9");
const RHEL9_NET = S("RHEL 9 ネットワークの設定と管理", "https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html-single/configuring_and_managing_networking/index", "RHEL 9");
const RHEL9_SELINUX = S("RHEL 9 SELinux の使用", "https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html-single/using_selinux/index", "RHEL 9");
const RHEL9_LVM = S("RHEL 9 論理ボリューム（LVM）の設定と管理", "https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_and_managing_logical_volumes/index", "RHEL 9");
const RHEL9_STORAGE = S("RHEL 9 ストレージデバイスの管理", "https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html-single/managing_storage_devices/index", "RHEL 9");
const RHEL9_VIRT = S("RHEL 9 仮想化の設定と管理（KVM・libvirt）", "https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html-single/configuring_and_managing_virtualization/index", "RHEL 9");
const RHEL9_VIRT_CREATE = S("RHEL 9 仮想マシンの作成（virt-install）", "https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/configuring_and_managing_virtualization/assembly_creating-virtual-machines_configuring-and-managing-virtualization", "RHEL 9");
const ROCKY94 = S("Rocky Linux 9.4 リリースノート", "https://docs.rockylinux.org/release_notes/9_4/", "Rocky Linux 9.4");
const FHS = S("Filesystem Hierarchy Standard（ディレクトリの標準）", "https://refspecs.linuxfoundation.org/fhs", "FHS 3.0");
const WINSRV = S("Windows Server のドキュメント（Microsoft Learn）", "https://learn.microsoft.com/windows-server/", "Windows Server 2025・2022");
const HYPERV = S("Hyper-V の概要（Microsoft Learn）", "https://learn.microsoft.com/windows-server/virtualization/hyper-v/overview", "Windows Server 2025");
const REDFISH = S("DMTF Redfish（BMC を操作する標準 API）", "https://www.dmtf.org/standards/redfish", "Redfish 2026.2");
const HTTPD = S("Apache HTTP Server 2.4 ドキュメント", "https://httpd.apache.org/docs/2.4/", "Apache 2.4");
const MARIADB_SEC = S("MariaDB mariadb-secure-installation", "https://mariadb.com/docs/server/clients-and-utilities/deployment-tools/mariadb-secure-installation", "MariaDB 10.5 以降");
const MARIADB_HC = S("MariaDB のコンテナで healthcheck.sh を使う", "https://mariadb.com/docs/server/server-management/automated-mariadb-deployment-and-administration/docker-and-mariadb/using-healthcheck-sh", "MariaDB 公式イメージ");
const POSTGRES = S("PostgreSQL ドキュメント", "https://www.postgresql.org/docs/", "版ごとに分かれている");
const KEEPALIVED = S("Keepalived ユーザーガイド（VRRP）", "https://keepalived.readthedocs.io/en/latest/index.html", "最新版");
const SYSTEMD = S("systemd（サービスの起動と管理）", "https://systemd.io/", "RHEL 9 に入っている版");
const VSPHERE8 = S("VMware vSphere 8.0 vCenter とホストの管理", "https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/8-0/vcenter-and-host-management-8-0.html", "vSphere 8.0");
const BROADCOM = S("Broadcom による VMware 事業の変更（ライセンス）", "https://news.broadcom.com/news/vmware-by-broadcom-business-transformation", "2023 年 12 月の発表");
const PROXMOX = S("Proxmox VE 管理ガイド", "https://pve.proxmox.com/pve-docs/", "Proxmox VE 9.x");
const LIBVIRT = S("libvirt ドキュメント（virsh など）", "https://libvirt.org/docs.html", "最新版");
const DOCKERFILE = S("Dockerfile リファレンス", "https://docs.docker.com/reference/dockerfile/", "最新版");
const COMPOSE_ORDER = S("Docker Compose：起動の順番を制御する（depends_on）", "https://docs.docker.com/compose/how-tos/startup-order/", "Compose 仕様（最新）");
const K8S = S("Kubernetes ドキュメント（日本語）", "https://kubernetes.io/ja/docs/", "最新と過去 4 つの版");
const CLOUDINIT = S("cloud-init ドキュメント（VM の初期設定）", "https://docs.cloud-init.io/en/latest/", "最新版");
const NIST = S("NIST SP 800-145 クラウドコンピューティングの定義", "https://csrc.nist.gov/pubs/sp/800/145/final", "2011 年版");

const SYNERGY = S("Synergy Research Group：クラウド市場シェア", "https://www.srgresearch.com/articles/cloud-market-annual-revenue-run-rate-topped-half-a-trillion-dollars-in-q1-as-growth-surge-continues", "2026 年第 1 四半期");
const FREE_PLANS = S("AWS 無料利用枠：無料プランと有料プラン", "https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html", "2025 年 7 月 15 日以降の新規アカウント");
const FREE_ACT = S("AWS 無料利用枠：追加クレジットの 5 つの操作（$20 ずつ）", "https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans-activities.html", "同上");
const FREE_BLOG = S("AWS ブログ：新規のお客様は最大 $200 のクレジット", "https://aws.amazon.com/blogs/aws/aws-free-tier-update-new-customers-can-get-started-and-explore-aws-with-up-to-200-in-credits", "2025 年 7 月の発表");
const FREE_TOP = S("AWS 無料利用枠（トップページ）", "https://aws.amazon.com/free/", "最新");
const SHARED = S("AWS 責任共有モデル", "https://aws.amazon.com/compliance/shared-responsibility-model/", "最新");
const BLOG_JP = S("AWS ブログ（日本語）", "https://aws.amazon.com/jp/blogs/news/", "随時更新");
const GLOBAL = S("AWS グローバルインフラストラクチャ", "https://aws.amazon.com/about-aws/global-infrastructure/", "最新（数は増える）");
const REGIONS = S("AWS リージョンとアベイラビリティゾーン", "https://docs.aws.amazon.com/global-infrastructure/latest/regions/aws-regions-availability-zones.html", "最新");
const AL2023 = S("Amazon Linux 2023 よくある質問（AL2 のサポート終了）", "https://aws.amazon.com/jp/linux/amazon-linux-2023/faqs/", "AL2023");
const IAM_BP = S("IAM のセキュリティのベストプラクティス", "https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html", "最新");
const VPC = S("Amazon VPC のしくみ（サブネット・ルートテーブル）", "https://docs.aws.amazon.com/vpc/latest/userguide/how-it-works.html", "最新");
const EC2_NAMES = S("Amazon EC2 インスタンスタイプの名前の付け方", "https://docs.aws.amazon.com/ec2/latest/instancetypes/instance-type-names.html", "最新");
const S3 = S("Amazon S3 とは（バケットとオブジェクト）", "https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html", "最新");
const RDS_MAZ = S("Amazon RDS のマルチ AZ 配置", "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZSingleStandby.html", "最新");
const SSM = S("AWS Systems Manager Session Manager", "https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager.html", "最新");
const CFN = S("AWS CloudFormation とは", "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/Welcome.html", "最新");
const OAC = S("CloudFront：S3 オリジンへのアクセスを制限する（OAC）", "https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html", "最新");
const WA = S("AWS Well-Architected フレームワーク", "https://aws.amazon.com/well-architected/", "最新");
const WA_DEF = S("Well-Architected：6 つの柱の定義", "https://docs.aws.amazon.com/wellarchitected/latest/framework/definitions.html", "最新");
const MIGRATE7R = S("AWS 規範ガイダンス：移行戦略（7 つの R）", "https://docs.aws.amazon.com/prescriptive-guidance/latest/large-migration-guide/migration-strategies.html", "最新");

const JP1_PRESS = S("日立 ニュースリリース：JP1 Version 13 を発売", "https://www.hitachi.com/ja-jp/press/articles/2023/06/0629/", "V13（2023 年 6 月 30 日発売）");
const JP1_TOP = S("統合システム運用管理 JP1（製品サイト・製品一覧）", "https://www.hitachi.co.jp/Prod/comp/soft1/jp1/", "最新（製品ごとに確認）");
const JP1_CLOUD = S("JP1 Cloud Service（SaaS 版）", "https://www.hitachi.co.jp/Prod/comp/soft1/jp1/product/jp1_cloud/index.html", "最新");
const JP1_CERT = S("JP1 認定資格制度", "https://www.hitachi.co.jp/Prod/comp/soft1/jp1/introduction/cert/about/index.html", "最新");
const JP1_EXAM = S("JP1 認定資格の試験", "https://www.hitachi.co.jp/Prod/comp/soft1/jp1/introduction/cert/exam_jp1/index.html", "最新");
const JP1_IM3_CAT = S("JP1/Integrated Management 3 カタログ（PDF）", "https://www.hitachi.co.jp/Prod/comp/soft1/download/catalog/ca/jp1v13_gpa01_im3_j.pdf", "V13");
const JP1_BASE_UG = S("JP1/Base User's Guide（英語版マニュアル）", "https://itpfdoc.hitachi.co.jp/manuals/3021/30213L0910e/INDEX.HTM", "V13（3021-3-L09-10(E)）");
const JP1_BASE_PORT = S("JP1/Base のポート番号一覧（英語版マニュアル）", "https://itpfdoc.hitachi.co.jp/manuals/3021/30213L0910e/BASE0497.HTM", "V13（3021-3-L09-10(E)）");
const JP1_BASE_FW = S("JP1/Base のファイアウォール通過方向（英語版）", "https://itpfdoc.hitachi.co.jp/manuals/3021/30213L0910e/BASE0496.HTM", "V13（3021-3-L09-10(E)）");
const JP1_IM_PORT = S("JP1/IM3 のポート番号（英語版マニュアル）", "https://itpfdoc.hitachi.co.jp/manuals/3021/30213L0140e/IMQR0077.HTM", "V13");
const JP1_IM_DESIGN = S("JP1/IM3 - Manager 導入・設計ガイド（英語版）", "https://itpfdoc.hitachi.co.jp/manuals/3021/30213L0220e/IMDS0004.HTM", "V13（3021-3-L02-20(E)）");
const JP1_IM_CONF = S("JP1/IM3 - Manager 構築ガイド（英語版）", "https://itpfdoc.hitachi.co.jp/manuals/3021/30213L0340e/IMKT0003.HTM", "V13（3021-3-L03-40(E)）");
const JP1_IM_ADMIN = S("JP1/IM3 - Manager 運用ガイド（英語版）", "https://itpfdoc.hitachi.co.jp/manuals/3021/30213L0440e/INDEX.HTM", "V13（3021-3-L04-40(E)）");
const JP1_AJS_MAN = S("JP1/AJS3 関連マニュアルの一覧（英語版）", "https://itpfdoc.hitachi.co.jp/manuals/3021/30213L4100e/AJSZ0087.HTM", "V13");

// ── Windows Server 編（2026-12-22 に確認） ──────────────────────────────
const W = (t, url, v) => ({ t, url, v, d: "2026-12-22" });
const WS25_LIFE = W("Windows Server 2025 のライフサイクル", "https://learn.microsoft.com/lifecycle/products/windows-server-2025", "Windows Server 2025");
const WS25_NEW = W("Windows Server 2025 の新機能", "https://learn.microsoft.com/windows-server/get-started/whats-new-windows-server-2025", "Windows Server 2025");
const WS25_REMOVED = W("Windows Server 2025 で削除・非推奨になった機能", "https://learn.microsoft.com/windows-server/get-started/removed-deprecated-features-windows-server-2025", "Windows Server 2025");
const AD_FL = W("Active Directory の機能レベル", "https://learn.microsoft.com/windows-server/identity/ad-ds/active-directory-functional-levels", "Windows Server 2016〜2025");
const AD_FOREST_NAME = W("フォレスト ルート ドメインの選び方（ドメイン名の決め方）", "https://learn.microsoft.com/windows-server/identity/ad-ds/plan/selecting-the-forest-root-domain", "Windows Server");
const GP_PROC = W("グループ ポリシーの処理（適用の順番と更新の間隔）", "https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/group-policy/group-policy-processing", "Windows Server 2025");
const MS16_072 = W("MS16-072：グループ ポリシーのセキュリティ更新（読み取りの許可）", "https://support.microsoft.com/help/3163622", "2016 年 6 月の更新");
const AD_PORTS = W("AD のドメインと信頼のためのファイアウォールの構成（ポート）", "https://learn.microsoft.com/en-us/troubleshoot/windows-server/identity/config-firewall-for-ad-domains-and-trusts", "Windows Server");
const LAPS = W("Windows LAPS の概要", "https://learn.microsoft.com/windows-server/identity/laps/laps-overview", "Windows Server 2019 以降");
const SMB_SIGN = W("SMB 署名の概要（既定で必須になる版）", "https://learn.microsoft.com/windows-server/storage/file-server/smb-signing", "Windows 11 24H2 など");
const NTLM_OFF = W("NTLM を既定で無効にする計画（Windows IT Pro Blog）", "https://techcommunity.microsoft.com/blog/windows-itpro-blog/advancing-windows-security-disabling-ntlm-by-default/4489526", "次の大きな版から");
const WSUS_DEP = W("WSUS の非推奨のお知らせ（Windows IT Pro Blog）", "https://techcommunity.microsoft.com/blog/windows-itpro-blog/windows-server-update-services-wsus-deprecation/4250436", "2024 年 9 月");
const CLOUD_SYNC = W("Entra Connect Sync から Cloud Sync への移行の判断ガイド", "https://learn.microsoft.com/entra/identity/hybrid/cloud-sync/connect-to-cloud-sync-decision-guide", "2026 年");
const TIER = W("Active Directory のティア モデル", "https://learn.microsoft.com/windows-server/identity/ad-ds/tier-model", "Windows Server");
const EAM = W("エンタープライズ アクセス モデル（特権アクセス）", "https://learn.microsoft.com/security/compass/privileged-access-access-model", "Microsoft セキュリティ");

const WS_DEP = W("Windows Server で削除・開発終了の機能（WSUS を含む）", "https://learn.microsoft.com/windows-server/get-started/removed-deprecated-features-windows-server", "Windows Server 2025・2028 プレビュー");
const PRN_DRV = W("サードパーティ製プリンター ドライバーのサービス終了の計画", "https://learn.microsoft.com/windows-hardware/drivers/print/end-of-servicing-plan-for-third-party-printer-drivers-on-windows", "2026〜2027 年");
const KB5005652 = W("KB5005652：ポイント アンド プリントの既定の変更", "https://support.microsoft.com/help/5005652", "2021 年 8 月");
const SHADOW = W("vssadmin（シャドウ コピー）", "https://learn.microsoft.com/windows-server/administration/windows-commands/vssadmin", "Windows Server");
const DFSN = W("DFS 名前空間の概要", "https://learn.microsoft.com/windows-server/storage/dfs-namespaces/dfs-overview", "Windows Server");
const FSRM = W("FSRM の概要", "https://learn.microsoft.com/windows-server/storage/fsrm/fsrm-overview", "Windows Server");
const CERT_TPL = W("証明書テンプレートの概念（AD CS）", "https://learn.microsoft.com/windows-server/identity/ad-cs/certificate-template-concepts", "Windows Server");
const IIS_BIND = W("New-IISSiteBinding", "https://learn.microsoft.com/powershell/module/iisadministration/new-iissitebinding", "IISAdministration");
const HV_SWITCH = W("Hyper-V の仮想スイッチの作成と構成", "https://learn.microsoft.com/windows-server/virtualization/hyper-v/get-started/create-a-virtual-switch-for-hyper-v-virtual-machines", "Windows Server");
const FAILOVER = W("フェールオーバー クラスタリングの概要", "https://learn.microsoft.com/windows-server/failover-clustering/failover-clustering-overview", "Windows Server");
const DHCP_FO = W("Add-DhcpServerv4Failover", "https://learn.microsoft.com/powershell/module/dhcpserver/add-dhcpserverv4failover", "DhcpServer");
const RDS_CAL = W("RDS の CAL によるライセンス", "https://learn.microsoft.com/windows-server/remote/remote-desktop-services/rds-client-access-license", "Windows Server");
const NPS_REG = W("NPS サーバーを AD DS に登録する", "https://learn.microsoft.com/windows-server/networking/technologies/nps/nps-manage-register", "Windows Server");
const NPS_CLIENT = W("New-NpsRadiusClient", "https://learn.microsoft.com/powershell/module/nps/new-npsradiusclient", "NPS");
const CG_EAP = W("Credential Guard の考慮事項と既知の問題", "https://learn.microsoft.com/windows/security/identity-protection/credential-guard/considerations-known-issues", "Windows 11");
const KB5066470 = W("KB5066470：NTLMv1 SSO のブロック", "https://support.microsoft.com/help/5066470", "2026 年 10 月の更新プログラム");
const ENTRA_NEW = W("Microsoft Entra の新機能", "https://learn.microsoft.com/entra/fundamentals/whats-new", "2026 年");

module.exports = {
  // サーバー編
  p1: [RHEL_LIFE, ROCKY94, WINSRV, REDFISH, RHEL9_NET, HTTPD, POSTGRES],
  p2: [FHS, SYSTEMD, RHEL9_SELINUX, RHEL9_LVM, RHEL9_STORAGE, MARIADB_SEC, POSTGRES, ROCKY94],
  p3: [ROCKY94, RHEL9_DOCS, RHEL9_NET, RHEL9_SELINUX, RHEL9_LVM, HTTPD, MARIADB_SEC, KEEPALIVED, REDFISH],
  // 仮想サーバー編
  v1: [NIST, BROADCOM, VSPHERE8, HYPERV, RHEL9_VIRT, PROXMOX, DOCKERFILE, K8S],
  v2: [VSPHERE8, HYPERV, RHEL9_VIRT, LIBVIRT, RHEL9_LVM, PROXMOX, DOCKERFILE],
  v3: [VSPHERE8, HYPERV, RHEL9_VIRT_CREATE, CLOUDINIT, DOCKERFILE, COMPOSE_ORDER, MARIADB_HC, PROXMOX],
  // AWS 編
  a1: [NIST, SYNERGY, FREE_PLANS, FREE_ACT, FREE_BLOG, FREE_TOP, SHARED, GLOBAL, AL2023, BLOG_JP],
  a2: [REGIONS, IAM_BP, VPC, EC2_NAMES, S3, RDS_MAZ, SSM, CFN, AL2023],
  a3: [WA, WA_DEF, VPC, RDS_MAZ, OAC, MIGRATE7R, SHARED, BLOG_JP],
  a4: [IAM_BP, FREE_PLANS, VPC, EC2_NAMES, SSM, RDS_MAZ, OAC, CFN, AL2023],
  // JP1 編
  j1: [JP1_PRESS, JP1_TOP, JP1_CLOUD, JP1_CERT, JP1_EXAM, JP1_IM3_CAT],
  j2: [JP1_TOP, JP1_BASE_UG, JP1_AJS_MAN, JP1_IM_DESIGN, JP1_IM_ADMIN, JP1_IM3_CAT, JP1_PRESS],
  j3: [JP1_BASE_PORT, JP1_BASE_FW, JP1_IM_PORT, JP1_IM_DESIGN, JP1_CLOUD, JP1_TOP],
  j4: [JP1_BASE_UG, JP1_IM_CONF, JP1_IM_ADMIN, JP1_AJS_MAN, JP1_BASE_PORT, JP1_IM_PORT],
  // Windows Server 編
  w1: [WS25_LIFE, WS25_NEW, WINSRV, WS25_REMOVED, NTLM_OFF, SMB_SIGN, WSUS_DEP, LAPS, CLOUD_SYNC],
  w2: [AD_FL, AD_FOREST_NAME, AD_PORTS, GP_PROC, MS16_072, LAPS, WS25_NEW, WINSRV],
  w3: [GP_PROC, MS16_072, LAPS, TIER, EAM, WSUS_DEP, SMB_SIGN, NTLM_OFF, CLOUD_SYNC, AD_PORTS],
  w4: [AD_FOREST_NAME, AD_FL, GP_PROC, LAPS, AD_PORTS, WS25_LIFE, WINSRV],
  w5: [DFSN, FSRM, SHADOW, KB5005652, PRN_DRV, WSUS_DEP, WS_DEP, CERT_TPL, IIS_BIND, HV_SWITCH, FAILOVER, DHCP_FO, RDS_CAL, NPS_REG, NPS_CLIENT, CG_EAP, KB5066470, CLOUD_SYNC, ENTRA_NEW],
};
