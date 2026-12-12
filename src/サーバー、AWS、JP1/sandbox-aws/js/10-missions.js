// ===== ミッション =====
const PV = () => A.vpcs.find((v) => v.name === "prod-vpc") || null;
const SN = (n) => { const v = PV(); return v ? A.subnets.find((s) => s.vpc === v.id && s.name === n) || null : null; };
const SGN = (n) => { const v = PV(); return v ? A.sgs.find((s) => s.vpc === v.id && s.name === n) || null : null; };
const INST = (n) => A.instances.find((i) => i.name === n && i.state !== "terminated") || null;
const TG = (n) => A.tgs.find((t) => t.name === n) || null;
const ALB = (n) => A.albs.find((a) => a.name === n) || null;
const RDS = (n) => A.rds.find((r) => r.id === n) || null;
const SITEB = () => A.s3.find((b) => !b.system && (b.site || A.cf.some((d) => d.origin === b.name) || b.objects.some((o) => o.key === "index.html"))) || null;
const MYB = () => A.s3.find((b) => !b.system && b !== SITEB()) || null;
const hasRule = (g, proto, port, src) => !!g && g.in.some((r) => (r.proto === proto || r.proto === "all") && (String(r.port) === String(port) || r.port === "all") && r.src === src);
const webInsts = () => A.instances.filter((i) => i.state === "running" && i.vpc === (PV() || {}).id && A.m[i.id] && SGN("web-sg") && i.sgs.includes(SGN("web-sg").id));
const PW = "Passw0rd#2026";
const UD = "#!/bin/bash\ndnf install -y httpd\necho \"<h1>Hello from $(hostname)</h1>\" > /var/www/html/index.html\nsystemctl enable --now httpd";
const SUBNETS = [["prod-public-1a", "10.0.1.0/24", "ap-northeast-1a"], ["prod-public-1c", "10.0.2.0/24", "ap-northeast-1c"], ["prod-app-1a", "10.0.11.0/24", "ap-northeast-1a"], ["prod-app-1c", "10.0.12.0/24", "ap-northeast-1c"], ["prod-db-1a", "10.0.21.0/24", "ap-northeast-1a"], ["prod-db-1c", "10.0.22.0/24", "ap-northeast-1c"]];
const ok = (x) => !!x;
function webCfg() { return { name: "web-1a", ami: AMIS[0].id, type: "t3.micro", subnet: SN("prod-app-1a").id, sgs: [SGN("web-sg").id], role: "ec2-web-role", disk: 8, enc: true, publicIp: "disable", userData: UD, key: "" }; }
function ssmRun(i, cmds, ans) { const m = A.m[i.id]; ssmOpen(i, true); for (const c of cmds) runAuto(m, c, ans || []); }
function runAuto(m, cmd, ans = []) { m.history.push(cmd); let r = shell(m, cmd), k = 0; while (r && r.prompt) r = r.prompt.fn(ans[k++] ?? PW); if (r && r.sql) { for (const q of ans.filter((x) => /;$/.test(x))) sqlLine(r.sql, q); } return r; }

const MISSIONS = [
  // ---------- アカウント ----------
  { id: "A-1", group: "アカウントの初期設定", title: "ルートユーザーを守り、予算アラートを付ける", page: "home",
    why: "ルートユーザーはアカウントの全権を持ちます。乗っ取られると止める手段がありません。最初に MFA を付け、普段は使わないようにします。あわせて、使いすぎに気づける予算アラートを設定します。",
    goals: [
      { t: "ルートユーザーに MFA を設定した", f: () => A.acct.rootMfa },
      { t: "残っていたルートユーザーのアクセスキーを削除した", f: () => !A.acct.rootKeys },
      { t: "AWS Budgets で月額の予算（例：30 USD・80% で通知）を作った", f: () => A.acct.budgets.length > 0 },
    ],
    hints: ["右上のアカウント名 → セキュリティ認証情報 で MFA とアクセスキーを扱います。", "ルートユーザーのアクセスキーは、漏れたらアカウントの全権を渡すのと同じです。作らないのが原則です。", "予算は「請求とコスト管理」→ Budgets。実際の額ではなく予測額でも通知できます。"],
    solve() { if (A.acct.signedIn !== "root") A.acct.signedIn = "root"; OPS.rootMfa(); OPS.delRootKey(); OPS.budget({ name: "monthly-budget", amount: 30, pct: 80, email: "ops@example.com" }); } },
  { id: "A-2", group: "アカウントの初期設定", title: "作業用の管理者ユーザーを作って切り替える", page: "iam", needs: ["A-1"],
    why: "毎日の作業は個人ごとのユーザーで行い、権限はグループで渡します。会社の本番環境では IAM Identity Center（シングルサインオン）が推奨ですが、ここでは仕組みが見えやすい IAM ユーザーで練習します。",
    goals: [
      { t: "グループ Admins を作り、AdministratorAccess を付けた", f: () => A.iam.groups.some((g) => g.name === "Admins" && g.policies.includes("AdministratorAccess")) },
      { t: "ユーザー admin01 を作り、コンソールのパスワードを設定して Admins に入れた", f: () => A.iam.users.some((u) => u.name === "admin01" && u.console && u.groups.includes("Admins")) },
      { t: "admin01 に MFA を設定した", f: () => A.iam.users.some((u) => u.name === "admin01" && u.mfa) },
      { t: "ルートユーザーからサインアウトし、admin01 でサインインした", f: () => A.acct.signedIn === "admin01" },
    ],
    hints: ["権限はユーザーに直接ではなく、グループに付けると管理が楽です（人が増えても同じグループに入れるだけ）。", "サインインし直しは、右上のアカウント名 → サインアウト → IAM ユーザーとしてサインイン。", "ここから先の作業は admin01 で行います。ルートユーザーは請求の設定など、ルートにしかできない作業のときだけ使います。"],
    solve() { if (!A.iam.groups.some((g) => g.name === "Admins")) OPS.group({ name: "Admins", policies: ["AdministratorAccess"] }); if (!A.iam.users.some((u) => u.name === "admin01")) OPS.user({ name: "admin01", console: true, pw: PW, groups: ["Admins"] }); OPS.userMfa("admin01"); OPS.signIn("admin01", PW, "123456"); } },
  { id: "A-3", group: "アカウントの初期設定", title: "操作ログと脅威検出を有効にする", page: "security", needs: ["A-2"],
    why: "誰がいつ何をしたかを残す CloudTrail と、怪しい動きを見つける GuardDuty は、最初に有効にしておく「見張り」です。CloudTrail のイベント履歴は 90 日しか残らないので、証跡を作って S3 に長く保存します。",
    goals: [
      { t: "CloudTrail の証跡を作った（全リージョン・S3 に保存）", f: () => !!A.acct.trail && A.acct.trail.multi },
      { t: "GuardDuty を有効にした", f: () => A.acct.guardduty },
      { t: "CloudTrail のイベント履歴で、自分の操作が記録されているのを見た", f: () => !!A.track.viewedEvents },
    ],
    hints: ["証跡のログファイルの検証を有効にすると、ログが書き換えられていないか確かめられます。", "GuardDuty は有効にするだけで、CloudTrail・VPC フローログ・DNS ログを分析し始めます。"],
    solve() { OPS.trail({ name: "org-trail", multi: true, validate: true }); OPS.guardduty(); A.track.viewedEvents = true; } },
  // ---------- ネットワーク ----------
  { id: "N-1", group: "ネットワーク（VPC）", title: "本番用の VPC を作る", page: "vpc", needs: ["A-2"],
    why: "最初からあるデフォルト VPC は、すべてのサブネットがインターネットにつながる練習用の作りです。本番は自分で設計した VPC を作ります。CIDR は後から広げにくいので、余裕を持って /16 にします。",
    goals: [
      { t: "名前 prod-vpc・CIDR 10.0.0.0/16 の VPC を作った", f: () => !!PV() && PV().cidr === "10.0.0.0/16" },
      { t: "DNS ホスト名を有効にした", f: () => !!PV() && PV().dnsHost },
    ],
    hints: ["社内ネットワークや別の VPC と将来つなぐ可能性があるなら、アドレスが重ならない範囲を選びます。", "「VPC など」を選ぶと一式を自動で作れますが、ここでは部品の意味を知るために「VPC のみ」で作ります。"],
    solve() { OPS.vpc({ name: "prod-vpc", cidr: "10.0.0.0/16", dnsHost: true }); } },
  { id: "N-2", group: "ネットワーク（VPC）", title: "2 つの AZ にサブネットを 6 つ作る", page: "vpc", tab: "subnets", needs: ["N-1"],
    why: "1 つの AZ（データセンター群）が止まっても動き続けるよう、同じ役割のサブネットを 2 つの AZ に作ります。役割ごとに、公開用（public）・アプリ用（app）・DB 用（db）の 3 層に分けます。",
    goals: SUBNETS.map(([n, c, az]) => ({ t: `${n}：${c}（${az}）`, f: () => { const s = SN(n); return !!s && s.cidr === c && s.az === az; } })),
    hints: ["/24 は 256 個のうち 251 個を使えます（AWS が先頭 4 個と最後の 1 個を予約）。", "名前に AZ の末尾（1a / 1c）を入れておくと、あとで迷いません。"],
    solve() { for (const [n, c, az] of SUBNETS) if (!SN(n)) OPS.subnet({ name: n, vpc: PV().id, cidr: c, az }); } },
  { id: "N-3", group: "ネットワーク（VPC）", title: "インターネットゲートウェイとパブリックのルート", page: "vpc", tab: "igw", needs: ["N-2"],
    why: "サブネットが「パブリック」になるかどうかは、名前ではなくルートテーブルで決まります。0.0.0.0/0 の行き先がインターネットゲートウェイになっているサブネットがパブリックです。",
    goals: [
      { t: "インターネットゲートウェイを作り、prod-vpc にアタッチした", f: () => !!PV() && !!igwOfVpc(PV().id) },
      { t: "ルートテーブル prod-public-rt に 0.0.0.0/0 → IGW を追加した", f: () => A.rts.some((r) => r.name === "prod-public-rt" && r.routes.some((x) => x.dst === "0.0.0.0/0" && x.target.startsWith("igw-"))) },
      { t: "prod-public-1a と prod-public-1c だけがパブリックになった（app・db はまだインターネットに出ない）", f: () => ok(SN("prod-public-1a")) && subnetPublic(SN("prod-public-1a").id) && subnetPublic(SN("prod-public-1c").id) && ["prod-app-1a", "prod-app-1c", "prod-db-1a", "prod-db-1c"].every((n) => SN(n) && !subnetPublic(SN(n).id)) },
    ],
    hints: ["作ったばかりのインターネットゲートウェイは「Detached」です。VPC にアタッチします。", "メインルートテーブルに 0.0.0.0/0 を足すと、関連付けていないサブネット全部がパブリックになってしまいます。専用のルートテーブルを作って関連付けます。"],
    solve() { let g = igwOfVpc(PV().id); if (!g) { g = OPS.igw({ name: "prod-igw" }); OPS.attachIgw(g.id, PV().id); } let r = A.rts.find((x) => x.name === "prod-public-rt"); if (!r) r = OPS.rt({ name: "prod-public-rt", vpc: PV().id }); OPS.route(r.id, "0.0.0.0/0", g.id); OPS.assoc(r.id, SN("prod-public-1a").id, true); OPS.assoc(r.id, SN("prod-public-1c").id, true); } },
  { id: "N-4", group: "ネットワーク（VPC）", title: "NAT ゲートウェイでプライベートから外へ出す", page: "vpc", tab: "nat", needs: ["N-3"],
    why: "アプリ用のサーバーはインターネットから直接入られないプライベートサブネットに置きます。ただし更新プログラムの取得などで外へ出る必要があるので、出る専用の出口（NAT ゲートウェイ）を通します。DB 用サブネットは外へ出る経路自体を作りません。",
    goals: [
      { t: "NAT ゲートウェイを作った（パブリックサブネットに置き、Elastic IP を付ける。またはリージョナル）", f: () => !!PV() && A.nats.some((n) => n.vpc === PV().id && natOk(n).ok) },
      { t: "prod-app-1a・1c は NAT 経由で外へ出られる", f: () => ok(SN("prod-app-1a")) && egress(SN("prod-app-1a").id, null).via === "nat" && egress(SN("prod-app-1c").id, null).via === "nat" },
      { t: "prod-db-1a・1c にはインターネットへの経路がない", f: () => ok(SN("prod-db-1a")) && !lookup(rtOf(SN("prod-db-1a").id), "8.8.8.8") && !lookup(rtOf(SN("prod-db-1c").id), "8.8.8.8") },
    ],
    hints: ["NAT ゲートウェイをプライベートサブネットに置くと、NAT 自身が外へ出られません（よくある間違い）。", "ゾーン NAT を 1 つだけにすると、その AZ が止まったときに両方の AZ が外へ出られなくなります。本番では AZ ごとに置くか、リージョナル NAT を使います（演習では 1 つで OK）。", "NAT ゲートウェイは時間課金です。演習後は必ず消します（Elastic IP も解放）。"],
    solve() { let n = A.nats.find((x) => x.vpc === PV().id); if (!n) { const e = OPS.eip(); n = OPS.nat({ name: "prod-nat-1a", subnet: SN("prod-public-1a").id, eip: e.id }); } let r = A.rts.find((x) => x.name === "prod-app-rt"); if (!r) r = OPS.rt({ name: "prod-app-rt", vpc: PV().id }); OPS.route(r.id, "0.0.0.0/0", n.id); OPS.assoc(r.id, SN("prod-app-1a").id, true); OPS.assoc(r.id, SN("prod-app-1c").id, true); let d = A.rts.find((x) => x.name === "prod-db-rt"); if (!d) d = OPS.rt({ name: "prod-db-rt", vpc: PV().id }); OPS.assoc(d.id, SN("prod-db-1a").id, true); OPS.assoc(d.id, SN("prod-db-1c").id, true); } },
  { id: "N-5", group: "ネットワーク（VPC）", title: "セキュリティグループを 3 層でつなぐ", page: "vpc", tab: "sg", needs: ["N-1"],
    why: "セキュリティグループは、リソースごとに付けるファイアウォールです。許可のソースに IP ではなく「別のセキュリティグループ」を指定すると、台数が増えても設定を変えずに「ALB からだけ」「Web からだけ」を表せます。",
    goals: [
      { t: "alb-sg：HTTP 80 をインターネット（0.0.0.0/0）から許可", f: () => hasRule(SGN("alb-sg"), "tcp", 80, "0.0.0.0/0") },
      { t: "web-sg：HTTP 80 を alb-sg からだけ許可（0.0.0.0/0 や SSH 22 は開けない）", f: () => { const g = SGN("web-sg"), a = SGN("alb-sg"); return !!g && !!a && hasRule(g, "tcp", 80, a.id) && !g.in.some((r) => r.src === "0.0.0.0/0" || String(r.port) === "22"); } },
      { t: "db-sg：MySQL 3306 を web-sg からだけ許可", f: () => { const g = SGN("db-sg"), w = SGN("web-sg"); return !!g && !!w && hasRule(g, "tcp", 3306, w.id) && g.in.every((r) => r.src === w.id); } },
    ],
    hints: ["セキュリティグループはステートフルです。許可した通信の戻りは自動で通るので、アウトバウンドは既定（すべて許可）のままで大丈夫です。", "サーバーへのログインは Session Manager を使うので、SSH（22）を開ける必要がありません。"],
    solve() { const v = PV().id; const a = SGN("alb-sg") || OPS.sg({ name: "alb-sg", vpc: v, desc: "ALB" }); const w = SGN("web-sg") || OPS.sg({ name: "web-sg", vpc: v, desc: "Web servers" }); const d = SGN("db-sg") || OPS.sg({ name: "db-sg", vpc: v, desc: "RDS" }); if (!hasRule(a, "tcp", 80, "0.0.0.0/0")) OPS.rule(a.id, { proto: "tcp", port: 80, src: "0.0.0.0/0" }); if (!hasRule(w, "tcp", 80, a.id)) OPS.rule(w.id, { proto: "tcp", port: 80, src: a.id }); if (!hasRule(d, "tcp", 3306, w.id)) OPS.rule(d.id, { proto: "tcp", port: 3306, src: w.id }); } },
  // ---------- サーバー ----------
  { id: "C-1", group: "サーバー（EC2）", title: "EC2 に付ける IAM ロールを作る", page: "iam", tab: "roles", needs: ["A-2"],
    why: "サーバーにアクセスキーを置く代わりに、IAM ロールを付けます。ロールの一時的な認証情報は自動で入れ替わるので、漏れる心配が小さくなります。Session Manager で入るための権限もここで渡します。",
    goals: [
      { t: "信頼されたエンティティが EC2 のロール ec2-web-role を作った", f: () => A.iam.roles.some((r) => r.name === "ec2-web-role" && r.trust === "ec2") },
      { t: "AmazonSSMManagedInstanceCore を付けた", f: () => A.iam.roles.some((r) => r.name === "ec2-web-role" && r.policies.includes("AmazonSSMManagedInstanceCore")) },
    ],
    hints: ["必要な権限だけを付けるのが「最小権限」です。AdministratorAccess をサーバーに付けるのは厳禁です。"],
    solve() { if (!A.iam.roles.some((r) => r.name === "ec2-web-role")) OPS.role({ name: "ec2-web-role", trust: "ec2", policies: ["AmazonSSMManagedInstanceCore"] }); else OPS.rolePolicy("ec2-web-role", "AmazonSSMManagedInstanceCore", true); } },
  { id: "C-2", group: "サーバー（EC2）", title: "プライベートサブネットに Web サーバーを立てる", page: "ec2", needs: ["N-4", "N-5", "C-1"],
    why: "EC2 は「AMI（OS のひな形）＋インスタンスタイプ（大きさ）＋置き場所（サブネット）＋セキュリティグループ」で起動します。ユーザーデータに書いたスクリプトは初回起動時に root で実行されるので、Web サーバーの導入まで自動化できます。",
    goals: [
      { t: "名前 web-1a・Amazon Linux 2023・t3.micro を prod-app-1a で起動した", f: () => { const i = INST("web-1a"); return !!i && i.subnet === (SN("prod-app-1a") || {}).id && AMIS.find((a) => a.id === i.ami).os === "al2023" && i.type === "t3.micro"; } },
      { t: "パブリック IP なし・セキュリティグループは web-sg", f: () => { const i = INST("web-1a"); return !!i && !i.pubIp && i.sgs.length === 1 && i.sgs[0] === (SGN("web-sg") || {}).id; } },
      { t: "IAM ロール ec2-web-role を付けた", f: () => (INST("web-1a") || {}).role === "ec2-web-role" },
      { t: "ユーザーデータで httpd が入り、起動した", f: () => { const i = INST("web-1a"); return !!i && !!A.m[i.id] && SVCactive(A.m[i.id], "httpd"); } },
      { t: "★ キーペアなし（Session Manager で入る）・EBS を暗号化", f: () => { const i = INST("web-1a"); return !!i && !i.key && i.enc; }, opt: true },
    ],
    hints: ["「ネットワーク設定」の編集で VPC を prod-vpc に変えます。そのままだとデフォルト VPC に置かれます。", "ユーザーデータの例：\n#!/bin/bash\ndnf install -y httpd\necho \"<h1>Hello from $(hostname)</h1>\" > /var/www/html/index.html\nsystemctl enable --now httpd", "httpd が入らないときは、NAT 経由で外へ出られるか（N-4）を確認します。ログは /var/log/cloud-init-output.log。"],
    cmdsNote: "ユーザーデータ（コンソールの「高度な詳細」に貼り付け）", cmds: [UD],
    solve() { if (!INST("web-1a")) launch(webCfg()); } },
  { id: "C-3", group: "サーバー（EC2）", title: "Session Manager でサーバーに入る", page: "ssm", needs: ["C-2"], mid: "web-1a",
    why: "Session Manager なら SSH の 22 番を開けず、鍵も配らずに、IAM の権限でブラウザからサーバーに入れます。操作の記録も残せます。",
    goals: [
      { t: "web-1a に Session Manager で接続した", f: () => !!(A.track.ssm || {})[(INST("web-1a") || {}).id] },
      { t: "サーバーの中で curl -I http://localhost/ が 200 OK", f: () => { const i = INST("web-1a"); return !!i && !!A.m[i.id] && !!A.m[i.id].track.curlLocal; } },
      { t: "curl https://checkip.amazonaws.com で、外から見えるアドレス（NAT の Elastic IP）を確かめた", f: () => { const i = INST("web-1a"); return !!i && !!A.m[i.id] && !!A.m[i.id].track.checkip; } },
      { t: "★ ec2-metadata で自分のインスタンス ID と AZ を見た", f: () => { const i = INST("web-1a"); return !!i && !!A.m[i.id] && A.m[i.id].history.some((h) => /ec2-metadata/.test(h)); }, opt: true },
    ],
    hints: ["Session Manager の最初のシェルは sh で、ユーザーは ssm-user です。sudo が使えます。bash と打つと見慣れたプロンプトになります。", "「オンラインにならない」ときは、IAM ロール（C-1）と、外へ出る経路（NAT）を確認します。"],
    cmds: ["bash", "whoami", "sudo systemctl status httpd", "curl -I http://localhost/", "curl https://checkip.amazonaws.com", "ec2-metadata -i -z", "cat /var/log/cloud-init-output.log", "aws sts get-caller-identity"],
    solve() { ssmRun(INST("web-1a"), ["bash", "curl -I http://localhost/", "curl https://checkip.amazonaws.com", "ec2-metadata -i -z"]); } },
  { id: "C-4", group: "サーバー（EC2）", title: "ALB でインターネットに公開する", page: "elb", needs: ["C-2"],
    why: "サーバーはプライベートのまま、パブリックサブネットに置いた ALB（ロードバランサー）だけを公開します。ALB はヘルスチェックで正常なサーバーにだけ振り分けます。",
    goals: [
      { t: "ターゲットグループ web-tg（HTTP:80・ヘルスチェック /）に web-1a を登録した", f: () => { const t = TG("web-tg"); return !!t && t.port === 80 && !!INST("web-1a") && t.targets.includes(INST("web-1a").id); } },
      { t: "ALB web-alb（インターネット向け・prod-public-1a と 1c・alb-sg）を作り、HTTP:80 を web-tg へ転送", f: () => { const a = ALB("web-alb"); return !!a && a.scheme === "internet-facing" && a.subnets.every((s) => subnetPublic(s)) && a.sgs.includes((SGN("alb-sg") || {}).id) && a.listeners.some((l) => l.tg === (TG("web-tg") || {}).id); } },
      { t: "web-1a のヘルスチェックが healthy", f: () => !!TG("web-tg") && !!INST("web-1a") && tgHealth(TG("web-tg"), INST("web-1a").id).state === "healthy" },
      { t: "「ブラウザ」タブで ALB の DNS 名を開き、ページが表示された", f: () => !!A.track.albOk },
    ],
    hints: ["ALB には 2 つ以上の AZ のサブネットが必要です。", "unhealthy の理由はターゲットグループの「ターゲット」タブに出ます（タイムアウトならセキュリティグループ、403 なら index.html がない など）。"],
    solve() { const t = TG("web-tg") || OPS.tg({ name: "web-tg", vpc: PV().id, port: 80, path: "/" }); if (!t.targets.includes(INST("web-1a").id)) OPS.register(t.id, INST("web-1a").id, true); if (!ALB("web-alb")) OPS.alb({ name: "web-alb", vpc: PV().id, subnets: [SN("prod-public-1a").id, SN("prod-public-1c").id], sgs: [SGN("alb-sg").id], tg: t.id }); const r = inetHttp(ALB("web-alb").dns); if (r.code === 200) A.track.albOk = Date.now(); } },
  { id: "C-5", group: "サーバー（EC2）", title: "Auto Scaling で 2 つの AZ に自動で並べる", page: "asg", needs: ["C-4"],
    why: "起動テンプレートに「どう作るか」を、Auto Scaling グループに「何台・どこに」を書きます。台数を保つので、1 台が壊れたり AZ が止まったりしても、自動で作り直されます。",
    goals: [
      { t: "起動テンプレート web-lt（AL2023・t3.micro・web-sg・ec2-web-role・ユーザーデータ）を作った", f: () => { const l = A.lts.find((x) => x.name === "web-lt"); return !!l && l.cfg.role === "ec2-web-role" && /httpd/.test(l.cfg.userData || "") && (l.cfg.sgs || []).includes((SGN("web-sg") || {}).id); } },
      { t: "Auto Scaling グループ web-asg：prod-app-1a と 1c・最小 2・希望 2・最大 4・web-tg・ELB ヘルスチェック", f: () => { const g = A.asgs.find((x) => x.name === "web-asg"); return !!g && g.min === 2 && g.desired === 2 && g.max === 4 && g.tgs.includes("web-tg") && g.hc === "ELB" && [SN("prod-app-1a"), SN("prod-app-1c")].every((s) => s && g.subnets.includes(s.id)); } },
      { t: "2 つの AZ に healthy なターゲットがそろった", f: () => { const t = TG("web-tg"); if (!t) return false; const h = t.targets.map(instOf).filter((i) => i && i.asg === "web-asg" && tgHealth(t, i.id).state === "healthy"); return new Set(h.map((i) => i.az)).size >= 2; } },
      { t: "web-asg のインスタンスを 1 台終了し、自動で置き換わるのを見た", f: () => !!A.track.asgReplaced },
      { t: "★ ターゲット追跡（平均 CPU 50%）のスケーリングポリシーを付けた", f: () => (A.asgs.find((x) => x.name === "web-asg") || {}).policy === 50, opt: true },
    ],
    hints: ["起動テンプレートにはサブネットを書かず、Auto Scaling グループ側で選びます。", "手で作った web-1a は、web-asg の台数に数えられません。慣れたら停止してかまいません。"],
    solve() { if (!A.lts.some((l) => l.name === "web-lt")) OPS.lt({ name: "web-lt", cfg: { ...webCfg(), name: "web-asg" } }); if (!A.asgs.some((g) => g.name === "web-asg")) OPS.asg({ name: "web-asg", lt: "web-lt", subnets: [SN("prod-app-1a").id, SN("prod-app-1c").id], min: 2, desired: 2, max: 4, tg: TG("web-tg").id, hc: "ELB", policy: 50 }); const g = A.asgs.find((x) => x.name === "web-asg"); const v = asgInstances(g)[0]; if (v) { termInst(v, "手動で終了"); asgReconcile(g, false); A.track.asgReplaced = true; } } },
  // ---------- データ ----------
  { id: "D-1", group: "データベースとストレージ", title: "RDS for MySQL をマルチ AZ で作る", page: "rds", needs: ["N-4", "N-5"],
    why: "RDS は OS やパッチ、バックアップを AWS に任せられるデータベースです。マルチ AZ にすると別の AZ に待機系が置かれ、障害時は自動で切り替わります（接続先のエンドポイント名は変わりません）。",
    goals: [
      { t: "DB サブネットグループ prod-db-subnets（prod-db-1a・1c）を作った", f: () => A.dbsgs.some((g) => g.name === "prod-db-subnets" && [SN("prod-db-1a"), SN("prod-db-1c")].every((s) => s && g.subnets.includes(s.id))) },
      { t: "DB 識別子 shop-db・MySQL 8.4・マルチ AZ・初期データベース名 shop", f: () => { const r = RDS("shop-db"); return !!r && r.multiAz && r.dbName === "shop"; } },
      { t: "パブリックアクセスなし・セキュリティグループ db-sg・自動バックアップ 7 日以上", f: () => { const r = RDS("shop-db"); return !!r && !r.public && r.sgs.length === 1 && r.sgs[0] === (SGN("db-sg") || {}).id && r.backup >= 7; } },
      { t: "★ 削除保護を有効にし、パスワードは Secrets Manager で管理", f: () => { const r = RDS("shop-db"); return !!r && r.delProt && r.managedPw; }, opt: true },
    ],
    hints: ["DB サブネットグループは「この DB をどのサブネットに置いてよいか」のリストです。2 つ以上の AZ が必要です。", "MySQL 8.0 は 2026 年 7 月で標準サポートが終わりました。新しく作るなら 8.4 です。"],
    solve() { if (!A.dbsgs.some((g) => g.name === "prod-db-subnets")) OPS.dbsg({ name: "prod-db-subnets", vpc: PV().id, subnets: [SN("prod-db-1a").id, SN("prod-db-1c").id] }); if (!RDS("shop-db")) newRds({ id: "shop-db", cls: "db.t4g.micro", multiAz: true, sng: "prod-db-subnets", sgs: [SGN("db-sg").id], public: false, user: "admin", pw: "DbAdmin#2026", dbName: "shop", storage: 20, backup: 7, delProt: false }); } },
  { id: "D-2", group: "データベースとストレージ", title: "EC2 から RDS につないでデータを入れる", page: "ssm", needs: ["D-1", "C-2"], mid: "web-1a",
    why: "アプリ（EC2）からデータベース（RDS）へは、VPC の中だけで通信します。接続先には IP ではなく RDS のエンドポイント名を使います（フェイルオーバーで IP が変わっても名前は同じ）。",
    goals: [
      { t: "web-1a に MySQL クライアント（mariadb105）を入れた", f: () => { const i = INST("web-1a"); return !!i && !!A.m[i.id] && A.m[i.id].pkgs.includes("mariadb105"); } },
      { t: "nc -zv で RDS の 3306 番に届くのを確かめた", f: () => { const r = RDS("shop-db"); return !!r && !!r.track.ncOk; } },
      { t: "mysql で shop にテーブルを作り、データを 1 行以上入れた", f: () => { const r = RDS("shop-db"); return !!r && !!r.track.dbRemoteIn && !!r.mysql.dbs.shop && Object.values(r.mysql.dbs.shop.tables).some((t) => t.rows.length); } },
    ],
    hints: ["エンドポイントは RDS の「接続とセキュリティ」タブにあります。", "つながらないときは、db-sg が web-sg からの 3306 を許可しているか（N-5）。RDS は ping に応答しないので、ping ではなく nc -zv で確かめます。"],
    cmds: ["sudo dnf install -y mariadb105 nmap-ncat", "nc -zv <RDS のエンドポイント> 3306", "mysql -h <RDS のエンドポイント> -u admin -p shop", "CREATE TABLE items (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50), price INT);", "INSERT INTO items (name, price) VALUES ('keyboard', 4800), ('mouse', 2200);", "SELECT * FROM items;", "exit"],
    solve() { const r = RDS("shop-db"); ssmRun(INST("web-1a"), ["sudo dnf install -y mariadb105 nmap-ncat", `nc -zv ${r.endpoint} 3306`, `mysql -h ${r.endpoint} -u admin -p${r.pw} shop -e "CREATE TABLE IF NOT EXISTS items (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50), price INT); INSERT INTO items (name, price) VALUES ('keyboard', 4800), ('mouse', 2200);"`]); } },
  { id: "D-3", group: "データベースとストレージ", title: "S3 バケットを安全な設定で作り、EC2 から使う", page: "s3", needs: ["C-3"], mid: "web-1a",
    why: "S3 は容量の上限がなく、とても壊れにくいオブジェクトストレージです。公開しないのが基本で、バージョニングで誤削除に備え、ライフサイクルで古いデータを安いクラスへ移したり消したりします。",
    goals: [
      { t: "バケットを作った（名前は全世界で一意。ブロックパブリックアクセスは 4 つとも有効のまま）", f: () => { const b = MYB(); return !!b && Object.values(b.bpa).every(Boolean); } },
      { t: "バージョニングを有効にし、ライフサイクルルールを 1 つ以上作った", f: () => { const b = MYB(); return !!b && b.versioning === "有効" && b.lifecycle.length > 0; } },
      { t: "ec2-web-role に S3 の権限を足し、web-1a から aws s3 cp でファイルを置いた", f: () => { const i = INST("web-1a"); const b = MYB(); return !!i && !!b && !!A.m[i.id] && !!A.m[i.id].track.s3put && b.objects.length > 0; } },
    ],
    hints: ["「test」や「backup」のような短い名前は、世界のどこかで使われています。会社名や日付を入れます。", "権限の足りないロールで aws s3 cp すると AccessDenied になります。ロールに AmazonS3FullAccess を付けます（本番ではそのバケットだけを許可するポリシーを自分で書きます）。", "S3 ゲートウェイエンドポイントを作ると、NAT を通らずに S3 に届きます（NAT のデータ処理料金の節約）。"],
    cmds: ["echo 'backup test' > /tmp/test.txt", "aws s3 ls", "aws s3 cp /tmp/test.txt s3://<バケット名>/backup/test.txt", "aws s3 ls s3://<バケット名>/backup/"],
    solve() { let b = MYB(); if (!b) { b = OPS.bucket("acme-study-" + hex(6)); } b.versioning = "有効"; if (!b.lifecycle.length) b.lifecycle.push({ name: "old-versions", noncurrentDays: 30, glacierDays: 90 }); OPS.rolePolicy("ec2-web-role", "AmazonS3FullAccess", true); ssmRun(INST("web-1a"), ["echo 'backup test' > /tmp/test.txt", `aws s3 cp /tmp/test.txt s3://${b.name}/backup/test.txt`]); } },
  { id: "D-4", group: "データベースとストレージ", title: "S3 と CloudFront で静的サイトを配信する", page: "cf", needs: ["A-2"],
    why: "HTML や画像だけのサイトなら、サーバーはいりません。S3 は非公開のまま、CloudFront だけが読めるようにして（OAC）、世界中のエッジから配信します。",
    goals: [
      { t: "サイト用のバケットを作り、index.html をアップロードした（非公開のまま）", f: () => { const b = SITEB(); return !!b && b.objects.some((o) => o.key === "index.html") && b.bpa.restrict; } },
      { t: "CloudFront ディストリビューション：オリジンはそのバケット・OAC を使う・デフォルトルートオブジェクト index.html", f: () => A.cf.some((d) => SITEB() && d.origin === SITEB().name && d.oac && d.root === "index.html") },
      { t: "CloudFront の URL でページが表示された", f: () => !!A.track.cfOk },
      { t: "S3 の URL を直接開くと 403（AccessDenied）になるのを確かめた", f: () => !!A.track.s3Direct403 },
    ],
    hints: ["CloudFront を作ると「S3 バケットポリシーを更新する必要があります」と出ます。表示されたポリシーをコピーして、S3 のアクセス許可 → バケットポリシーに貼り付けます。", "S3 の「静的ウェブサイトホスティング」を使う方法もありますが、バケットを公開する必要があります。CloudFront＋OAC なら公開しなくて済みます。"],
    solve() { let b = SITEB(); if (!b) { b = OPS.bucket("acme-site-" + hex(6)); b.site = true; } OPS.upload(b.name, "index.html", 220, "<!doctype html><title>ACME</title><h1>ACME の静的サイト</h1><p>S3 + CloudFront で配信中</p>\n"); let d = A.cf.find((x) => x.origin === b.name); if (!d) d = OPS.dist({ origin: b.name, oac: true, root: "index.html" }); OPS.putPolicy(b.name, OPS.cfPolicyText(d)); if (inetHttp(d.domain).code === 200) A.track.cfOk = true; if (inetHttp(`${b.name}.s3.ap-northeast-1.amazonaws.com/index.html`).code === 403) A.track.s3Direct403 = true; } },
  // ---------- 運用 ----------
  { id: "M-1", group: "運用（監視・バックアップ・IaC）", title: "CloudWatch アラームでメール通知する", page: "cw", needs: ["C-5"],
    why: "メトリクスがしきい値を超えたら、SNS トピック経由でメールを送ります。負荷をかけて、アラーム → 通知 → Auto Scaling による台数の追加までを確かめます。",
    goals: [
      { t: "SNS トピック ops-alerts を作り、メールの購読を「確認」した", f: () => A.sns.some((t) => t.name === "ops-alerts" && t.subs.some((s) => s.confirmed)) },
      { t: "web-asg の平均 CPU が 80% を超えたら ops-alerts に通知するアラームを作った", f: () => A.alarms.some((a) => a.asg === "web-asg" && a.th <= 80 && a.topic === "ops-alerts") },
      { t: "stress-ng で負荷をかけ、時間を進めて、アラームのメールが届いた", f: () => !!A.track.alarmMailed },
      { t: "★ 負荷によって Auto Scaling が台数を増やした", f: () => !!A.track.scaleOut, opt: true },
    ],
    hints: ["SNS のメール購読は、届いた確認メールのリンクを押すまで有効になりません（「受信箱」タブ）。", "負荷は Session Manager で web-asg のインスタンスに入り、sudo dnf install -y stress-ng → stress-ng --cpu 2 --timeout 600。", "アラームは 5 分ごとのデータで判定するので、画面上部の「時間を進める」を押します。"],
    cmds: ["sudo dnf install -y stress-ng", "stress-ng --cpu 2 --timeout 600", "uptime", "pkill stress-ng"],
    solve() { if (!A.sns.some((t) => t.name === "ops-alerts")) { OPS.topic("ops-alerts"); OPS.subscribe("ops-alerts", "ops@example.com"); } OPS.confirm("ops-alerts", "ops@example.com"); if (!A.alarms.some((a) => a.asg === "web-asg")) OPS.alarm({ name: "web-asg-cpu-high", asg: "web-asg", th: 80, periods: 2, topic: "ops-alerts" }); const g = A.asgs.find((x) => x.name === "web-asg"); asgInstances(g).forEach((i) => { i.load = 95; i.loadUntil = A.clock + 30; }); tick(15); asgInstances(g).forEach((i) => (i.load = 0)); tick(15); } },
  { id: "M-2", group: "運用（監視・バックアップ・IaC）", title: "AWS Backup で毎日バックアップする", page: "backup", needs: ["D-1", "C-2"],
    why: "バックアップは「取る設定」と「戻せるか」の両方が大切です。AWS Backup なら、EC2・RDS・EFS などのバックアップを 1 つのプランで、スケジュールと保持期間をそろえて管理できます。",
    goals: [
      { t: "バックアッププラン daily-backup（毎日・保持 35 日）を作った", f: () => A.backup.plans.some((p) => p.name === "daily-backup" && p.retain >= 7) },
      { t: "リソースの割り当てに shop-db と web 系の EC2 を入れた（タグ Backup=daily でも可）", f: () => { const p = A.backup.plans.find((x) => x.name === "daily-backup"); if (!p) return false; const t = backupTargets(p); return t.includes("rds:shop-db") && t.some((x) => instOf(x)); } },
      { t: "オンデマンドでバックアップを実行し、復旧ポイントができた", f: () => A.backup.points.some((x) => x.res === "rds:shop-db") },
    ],
    hints: ["RDS の自動バックアップ（D-1）は最大 35 日。もっと長く残す・別リージョンにコピーするなどは AWS Backup で行います。", "タグで割り当てると、あとから作ったサーバーにタグを付けるだけで対象に入ります。"],
    solve() { OPS.plan({ name: "daily-backup", retain: 35, resources: ["rds:shop-db", INST("web-1a").id] }); backupRun(A.backup.plans.find((p) => p.name === "daily-backup"), "オンデマンド"); } },
  { id: "M-3", group: "運用（監視・バックアップ・IaC）", title: "構成をコード（IaC）にして別環境を作る", page: "cfn", needs: ["N-5"],
    why: "手作業の構築は、同じものをもう一度作るときに間違えます。CloudFormation のテンプレートにしておけば、検証環境（stg）を同じ形で作り、要らなくなったらまとめて消せます。",
    goals: [
      { t: "IaC ジェネレーターで prod-vpc のテンプレートを出力した", f: () => !!A.track.iacGen },
      { t: "そのテンプレートからスタック stg-network（EnvName=stg・VpcCidr=10.1.0.0/16）を作った", f: () => A.stacks.some((s) => s.name === "stg-network" && (s.status === "CREATE_COMPLETE" || s.status === "DELETE_COMPLETE") && s.params.VpcCidr === "10.1.0.0/16") },
      { t: "スタックを削除し、作られたリソースがまとめて消えた", f: () => A.stacks.some((s) => s.name === "stg-network" && s.status === "DELETE_COMPLETE") && !A.vpcs.some((v) => v.stack === "stg-network") },
    ],
    hints: ["スタックで作ったリソースを手で変更すると「ドリフト」になります。変更はテンプレート側で行います。", "現場では CloudFormation のほか、AWS CDK（プログラミング言語で書く）や Terraform もよく使われます。"],
    solve() { A.track.iacGen = true; if (!A.stacks.some((s) => s.name === "stg-network" && s.status === "CREATE_COMPLETE")) stackCreate("stg-network", "stg", "10.1.0.0/16"); stackDelete("stg-network"); } },
  // ---------- トラブル ----------
  { id: "T-1", group: "トラブル対応", title: "サイトが 504 Gateway Timeout になった", page: "elb", needs: ["C-5"],
    why: "変更作業のあと、利用者から「サイトが開かない」と連絡がありました。ALB のエラーコードと、ターゲットのヘルスチェックの理由から原因を探します。",
    story: "障害を起こすと、web-sg のルールが別のポートに書き換えられます。",
    goals: [
      { t: "web-sg が alb-sg からの HTTP 80 を許可している", f: () => hasRule(SGN("web-sg"), "tcp", 80, (SGN("alb-sg") || {}).id) },
      { t: "web-tg に healthy なターゲットが 2 台以上ある", f: () => { const t = TG("web-tg"); return !!t && t.targets.filter((x) => tgHealth(t, x).state === "healthy").length >= 2; } },
      { t: "ブラウザで ALB を開き、ページが表示された（障害のあとで）", f: () => (A.track.albOk || 0) >= (A.track.t1 || 0) },
    ],
    hints: ["502 はターゲットが接続を拒否、503 は使えるターゲットがない、504 はターゲットからの応答がない（タイムアウト）。", "正常なターゲットが 0 台になると、ALB は全部のターゲットに送ります（フェイルオープン）。", "ターゲットの「ヘルスステータスの詳細」に Target.Timeout と出たら、まずセキュリティグループ。"],
    brk() { const w = SGN("web-sg"), a = SGN("alb-sg"); w.in = w.in.filter((r) => !(r.src === a.id && String(r.port) === "80")); w.in.push({ proto: "tcp", port: "8080", src: a.id, desc: "changed" }); logEvent("AuthorizeSecurityGroupIngress", "web-sg：tcp/8080 ← alb-sg（変更作業）"); A.track.t1 = Date.now(); },
    solve() { const w = SGN("web-sg"), a = SGN("alb-sg"); w.in = w.in.filter((r) => String(r.port) !== "8080"); if (!hasRule(w, "tcp", 80, a.id)) OPS.rule(w.id, { proto: "tcp", port: 80, src: a.id }); if (inetHttp(ALB("web-alb").dns).code === 200) A.track.albOk = Date.now(); } },
  { id: "T-2", group: "トラブル対応", title: "サーバーで dnf が終わらない", page: "vpc", tab: "rt", needs: ["C-3"], mid: "web-1a",
    why: "ネットワークの整理をしたあと、プライベートサブネットのサーバーで dnf がタイムアウトするようになりました。サーバーから外へ出る経路をたどります。",
    story: "障害を起こすと、アプリ用ルートテーブルの 0.0.0.0/0 の行き先が書き換えられます。",
    goals: [
      { t: "prod-app-1a・1c が NAT 経由で外へ出られる", f: () => ok(SN("prod-app-1a")) && egress(SN("prod-app-1a").id, null).via === "nat" && egress(SN("prod-app-1c").id, null).via === "nat" },
      { t: "web-1a で dnf install が成功した（障害のあとで）", f: () => { const i = INST("web-1a"); return !!i && !!A.m[i.id] && (A.m[i.id].track.dnfAt || 0) >= (A.track.t2 || 0); } },
    ],
    hints: ["プライベートサブネットのサーバーにはパブリック IP がないので、インターネットゲートウェイに向けても外へ出られません。", "curl https://checkip.amazonaws.com が通るかで、外へ出られるかをすばやく確かめられます。"],
    cmds: ["curl https://checkip.amazonaws.com", "sudo dnf install -y htop"],
    brk() { const r = A.rts.find((x) => x.name === "prod-app-rt"); const g = igwOfVpc(PV().id); r.routes = r.routes.filter((x) => x.dst !== "0.0.0.0/0"); r.routes.push({ dst: "0.0.0.0/0", target: g.id }); logEvent("ReplaceRoute", "prod-app-rt：0.0.0.0/0 → " + g.id + "（変更作業）"); A.track.t2 = Date.now(); },
    solve() { const r = A.rts.find((x) => x.name === "prod-app-rt"); const n = A.nats.find((x) => x.vpc === PV().id); OPS.route(r.id, "0.0.0.0/0", n.id); ssmRun(INST("web-1a"), ["sudo dnf install -y htop"]); } },
  { id: "T-3", group: "トラブル対応", title: "アプリから DB につながらない", page: "rds", needs: ["D-2"], mid: "web-1a",
    why: "セキュリティの見直しのあと、Web サーバーから RDS への接続がタイムアウトするようになりました。",
    story: "障害を起こすと、db-sg の許可元が書き換えられます。",
    goals: [
      { t: "db-sg が web-sg からの 3306 を許可している", f: () => hasRule(SGN("db-sg"), "tcp", 3306, (SGN("web-sg") || {}).id) },
      { t: "web-1a から RDS に接続できた（障害のあとで）", f: () => { const r = RDS("shop-db"); return !!r && (r.track.dbRemoteAt || 0) >= (A.track.t3 || 0); } },
    ],
    hints: ["タイムアウト（応答なし）はセキュリティグループ、Access denied はユーザー名・パスワード、と症状で切り分けます。", "許可元を IP で書くと、Auto Scaling で台数や IP が変わったときに漏れます。セキュリティグループで指定します。"],
    cmds: ["nc -zv <RDS のエンドポイント> 3306", "mysql -h <RDS のエンドポイント> -u admin -p shop -e 'SELECT * FROM items;'"],
    brk() { const d = SGN("db-sg"), a = SGN("alb-sg"); d.in = [{ proto: "tcp", port: "3306", src: a.id, desc: "changed" }]; logEvent("ModifySecurityGroupRules", "db-sg：3306 ← alb-sg（見直し作業）"); A.track.t3 = Date.now(); },
    solve() { const d = SGN("db-sg"), w = SGN("web-sg"); d.in = []; OPS.rule(d.id, { proto: "tcp", port: 3306, src: w.id }); const r = RDS("shop-db"); ssmRun(INST("web-1a"), [`mysql -h ${r.endpoint} -u admin -p${r.pw} shop -e "SELECT * FROM items;"`]); } },
  { id: "T-4", group: "トラブル対応", title: "請求が想定より高い", page: "billing", needs: ["A-1"],
    why: "月の予測額が予算を超えたと Budgets からメールが来ました。Cost Explorer で何にお金がかかっているかを見て、使っていないリソースを片付けます。",
    story: "障害を起こすと、誰かが作って放置したリソース（大きな EC2・未使用の EIP・未使用の EBS・使っていない NAT）が現れます。",
    goals: [
      { t: "放置されていた m7i.4xlarge（test-big）を停止または終了した", f: () => !A.instances.some((i) => i.name === "test-big" && i.state === "running") },
      { t: "どこにも付いていない Elastic IP を解放した", f: () => !A.eips.some((e) => !e.assoc) },
      { t: "未使用（available）の EBS ボリュームを削除した", f: () => !A.volumes.some((v) => v.state === "available") },
      { t: "デフォルト VPC に作られていた NAT ゲートウェイを削除した", f: () => !A.nats.some((n) => vpcOf(n.vpc) && vpcOf(n.vpc).def) },
    ],
    hints: ["Cost Explorer はサービス別・リソース別に分けて見ます。", "停止中の EC2 は時間料金はかかりませんが、EBS ボリュームの料金はかかり続けます。", "現場では、リソースに Owner や Project のタグを付けておくと「これは誰の？」がすぐ分かります。"],
    brk() { const dv = A.vpcs.find((v) => v.def); const ds = A.subnets.find((s) => s.vpc === dv.id); const dsg = A.sgs.find((g) => g.vpc === dv.id && g.name === "default"); const i = launch({ name: "test-big", ami: AMIS[0].id, type: "m7i.4xlarge", subnet: ds.id, sgs: [dsg.id], disk: 100, enc: false, publicIp: "enable" }, true); i.tags = {}; A.eips.push({ id: "eipalloc-0" + hex(16), ip: randPublic(), assoc: null }); A.volumes.push({ id: rid("vol"), size: 500, type: "gp3", state: "available", inst: null, enc: false, az: "ap-northeast-1a" }); const e = { id: "eipalloc-0" + hex(16), ip: randPublic(), assoc: null }; A.eips.push(e); const n = { id: "nat-0" + hex(16), name: "old-nat", vpc: dv.id, subnet: ds.id, mode: "zonal", state: "available", eip: e.id, ip: e.ip }; e.assoc = n.id; A.nats.push(n); logEvent("RunInstances", "test-big（m7i.4xlarge・3 か月前に作成）"); if (!A.acct.budgets.length) OPS.budget({ name: "monthly-budget", amount: 30, pct: 80, email: "ops@example.com" }); evalBudgets(); A.track.t4 = Date.now(); },
    solve() { const i = A.instances.find((x) => x.name === "test-big" && x.state !== "terminated"); if (i) termInst(i, "不要"); A.nats.filter((n) => vpcOf(n.vpc) && vpcOf(n.vpc).def).forEach((n) => OPS.delNat(n.id)); A.eips.filter((e) => !e.assoc).forEach((e) => OPS.releaseEip(e.id)); A.volumes.filter((v) => v.state === "available").forEach((v) => OPS.delVol(v.id)); } },
  { id: "F-1", group: "トラブル対応", title: "演習のあとに全部片付ける", page: "billing", needs: ["A-2"],
    why: "本物の AWS では、消し忘れがそのまま請求になります。依存関係の順番（中身 → 入れ物）で消していきます。削除できないときのエラーメッセージが、次に消すものを教えてくれます。",
    goals: [
      { t: "EC2・Auto Scaling・ALB・RDS・NAT ゲートウェイがすべてなくなった", f: () => !!A.track.built && !A.instances.some((i) => i.state === "running" || i.state === "stopped") && !A.asgs.length && !A.albs.length && !A.rds.length && !A.nats.length },
      { t: "Elastic IP をすべて解放し、prod-vpc を削除した", f: () => !!A.track.built && !A.eips.length && !PV() },
      { t: "月の予測額（GuardDuty を除く）がほぼ 0（1 USD 未満）になった", f: () => !!A.track.built && costLines().filter((x) => x.svc !== "GuardDuty").reduce((a, x) => a + x.usd, 0) < 1 },
    ],
    hints: ["順番の目安：Auto Scaling グループ → ALB → ターゲットグループ → EC2 → RDS → NAT ゲートウェイ → Elastic IP → VPC（サブネット・ルートテーブル・IGW・SG は VPC の削除でまとめて消えます）。", "S3 バケットは空にしてから削除します。CloudFront は無効化してから削除します。", "RDS の削除保護が有効なら、先に変更でオフにします。"],
    solve() { [...A.asgs].forEach((g) => OPS.delAsg(g.name)); [...A.albs].forEach((a) => OPS.delAlb(a.id)); A.instances.filter((i) => i.state !== "terminated").forEach((i) => termInst(i, "片付け")); [...A.rds].forEach((r) => { r.delProt = false; OPS.delRds(r.id, false); }); [...A.nats].forEach((n) => OPS.delNat(n.id)); [...A.eips].forEach((e) => OPS.releaseEip(e.id)); A.volumes = A.volumes.filter((v) => v.state === "in-use"); [...A.endpoints].forEach((e) => OPS.delEndpoint(e.id)); if (PV()) OPS.delVpc(PV().id); A.cf.forEach((d) => (d.enabled = false)); [...A.cf].forEach((d) => OPS.delDist(d.id)); A.s3.forEach((b) => (b.objects = [])); [...A.s3].forEach((b) => OPS.delBucket(b.name)); A.acct.guardduty = false; A.backup.points = []; A.snaps = []; } },
];
const MI = Object.fromEntries(MISSIONS.map((x) => [x.id, x]));
const GROUPS = [...new Set(MISSIONS.map((m) => m.group))];
function goalsState(ms) { return ms.goals.map((g) => { let v = false; try { v = !!g.f(); } catch { v = false; } return { ...g, ok: v }; }); }
function missionDone(id) { const ms = MI[id]; if (ms.brk && !A.track["brk_" + id]) return false; return goalsState(ms).every((g) => g.ok || g.opt); }
function prepare(id, seen = new Set()) {
  for (const n of MI[id].needs || []) {
    if (seen.has(n)) continue; seen.add(n);
    if (!missionDone(n)) { prepare(n, seen); const r = doOp(() => MI[n].solve()); if (!r.ok) console.warn("solve", n, r.e); }
    if (missionDone(n)) A.done[n] = true;
  }
}
