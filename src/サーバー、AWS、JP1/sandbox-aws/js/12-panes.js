// ===== コンソールの操作、ブラウザ・構成図・受信箱 =====
const num = (v) => +v;
const CA = {
  page(a) { A.page = a; MSG = { t: "", k: "" }; },
  ptab(a) { const [p, t] = a.split(":"); (A.ui.tab = A.ui.tab || {})[p] = t; },
  signin() { const f = F("si"); OPS.signIn(f.user || "root", f.pw, f.code); F("si").pw = ""; F("si").code = ""; return `${f.user === "root" ? "ルートユーザー" : f.user} でサインインしました`; },
  rootMfa() { const f = F("mfa"); if (!/^\d{6}$/.test(f.c1 || "") || !/^\d{6}$/.test(f.c2 || "")) bad("6 桁のコードを 2 つ入れます（演習なので任意の数字で OK）"); OPS.rootMfa(); return "ルートユーザーに MFA を割り当てました"; },
  delRootKey() { OPS.delRootKey(); return "ルートユーザーのアクセスキーを削除しました"; },
  budget() { OPS.budget(F("bud")); return "予算を作成しました"; },
  user() { const f = F("user"); OPS.user({ name: f.name, console: f.console, pw: f.pw, groups: f.groups || [] }); A.ui.f.user = {}; return `ユーザー ${f.name} を作成しました`; },
  userMfa(u) { OPS.userMfa(u); return `${u} に MFA を割り当てました`; },
  group() { const f = F("group"); OPS.group({ name: f.name, policies: f.policies || [] }); A.ui.f.group = {}; return `グループ ${f.name} を作成しました`; },
  role() { const f = F("role"); OPS.role({ name: f.name, trust: f.trust, policies: f.policies || [] }); A.ui.f.role = {}; return `ロール ${f.name} を作成しました`; },
  rolePolicy(a, el) { const [r, p] = a.split("|"); OPS.rolePolicy(r, p, el.checked); return `${r}：${p} を${el.checked ? "付けました" : "外しました"}`; },
  trail() { const f = F("trail"); OPS.trail({ name: f.name || "org-trail", multi: f.multi !== false, validate: f.validate !== false }); return "証跡を作成しました"; },
  guardduty() { OPS.guardduty(); return "GuardDuty を有効にしました"; },
  gdSample() { A.acct.findings = [{ sev: "中", type: "Recon:EC2/PortProbeUnprotectedPort" }, { sev: "高", type: "UnauthorizedAccess:IAMUser/InstanceCredentialExfiltration.OutsideAWS" }, { sev: "低", type: "Policy:S3/BucketBlockPublicAccessDisabled" }]; return "サンプルの検出結果を作りました（実際の脅威ではありません）"; },
  vpc() { const f = F("vpc"); const v = OPS.vpc({ name: f.name, cidr: f.cidr, dnsHost: f.dnsHost !== false }); A.ui.vf = v.id; A.ui.f.vpc = {}; return `VPC ${v.name || v.id} を作成しました（メインルートテーブルと default セキュリティグループも自動で作られます）`; },
  delVpc(id) { OPS.delVpc(id); return "VPC を削除しました"; },
  subnet() { const f = F("subnet"); const s = OPS.subnet({ name: f.name, vpc: f.vpc || A.ui.vf, cidr: f.cidr, az: f.az || AZS[0] }); F("subnet").name = ""; F("subnet").cidr = ""; return `サブネット ${s.name || s.id} を作成しました`; },
  delSubnet(id) { OPS.delSubnet(id); return "サブネットを削除しました"; },
  rt() { const f = F("rt"); const r = OPS.rt({ name: f.name, vpc: f.vpc || A.ui.vf }); A.ui.f.rt = {}; return `ルートテーブル ${r.name || r.id} を作成しました`; },
  route(id) { const f = F("route_" + id); OPS.route(id, f.dst || "0.0.0.0/0", f.target); return "ルートを追加しました"; },
  delRoute(a) { const [id, dst] = a.split("|"); OPS.delRoute(id, dst); return "ルートを削除しました"; },
  assoc(a, el) { const [r, s] = a.split("|"); OPS.assoc(r, s, el.checked); return el.checked ? "関連付けました" : "関連付けを外しました（メインルートテーブルを使います）"; },
  delRt(id) { OPS.delRt(id); return "ルートテーブルを削除しました"; },
  igw() { const g = OPS.igw({ name: F("igw").name }); A.ui.f.igw = {}; return `インターネットゲートウェイ ${g.id} を作成しました（まだ Detached）`; },
  detachIgw(id) { OPS.detachIgw(id); return "デタッチしました"; },
  delIgw(id) { OPS.delIgw(id); return "削除しました"; },
  nat() { const f = F("nat"); const n = OPS.nat({ name: f.name, mode: f.mode, subnet: f.subnet, eip: f.eip, vpc: f.vpc || A.ui.vf }); A.ui.f.nat = {}; return `NAT ゲートウェイ ${n.name || n.id} を作成しました（${natOk(n).ok ? "外へ出られます" : natOk(n).why}）`; },
  delNat(id) { OPS.delNat(id); return "NAT ゲートウェイを削除しました。Elastic IP は解放するまで課金されます"; },
  eip() { const e = OPS.eip(); F("nat").eip = e.id; return `Elastic IP ${e.ip} を割り当てました`; },
  releaseEip(id) { OPS.releaseEip(id); return "Elastic IP を解放しました"; },
  sg() { const f = F("sg"); const g = OPS.sg({ name: f.name, desc: f.desc, vpc: f.vpc || A.ui.vf }); A.ui.f.sg = {}; return `セキュリティグループ ${g.name} を作成しました（インバウンドは空＝すべて拒否）`; },
  rule(id) { const f = F("rule_" + id); const t = RULE_TYPES[f.type || "HTTP"]; const port = t.port === "?" ? f.port : t.port; const src = (f.srcKind || "cidr") === "sg" ? f.srcSg : f.cidr || "0.0.0.0/0"; OPS.rule(id, { proto: t.proto, port, src }); return "ルールを追加しました"; },
  delRule(a) { const [id, k] = a.split("|"); OPS.delRule(id, +k); return "ルールを削除しました"; },
  delSg(id) { OPS.delSg(id); return "セキュリティグループを削除しました"; },
  endpoint() { const f = F("ep"); OPS.endpoint({ vpc: f.vpc || A.ui.vf, svc: f.svc || "s3", rts: f.rts || [] }); return "エンドポイントを作成しました"; },
  delEndpoint(id) { OPS.delEndpoint(id); return "エンドポイントを削除しました"; },
  launch() { const f = F("launch"); need("ec2:RunInstances"); const i = launch({ ...f, disk: +f.disk, sgs: f.sgs || [] }); A.ui.f.launch = { vpc: f.vpc }; return `インスタンス ${i.name || i.id} を起動しました（${i.az}・${i.privateIp}）。${AMIS.find((x) => x.id === i.ami).os === "al2023" && i.userData ? "ユーザーデータは /var/log/cloud-init-output.log で確認できます" : ""}`; },
  udSample(f) { F(f).userData = UD; },
  ltCopy() { const s = F("launch"); const t = F("lt"); Object.assign(t, clone(s), { name: t.name || "web-lt" }); delete t.subnet; return "入力内容をコピーしました"; },
  lt() { const f = F("lt"); if (!(f.sgs || []).length) bad("セキュリティグループを選びます"); const t = OPS.lt({ name: f.name, cfg: { ...f, name: "", disk: +f.disk || 8, sgs: f.sgs || [] } }); A.ui.f.lt = {}; return `起動テンプレート ${t.name} を作成しました`; },
  ssmStart(id) { const i = instOf(id); ssmOpen(i); A.ws = "term"; A.termMid = id; return `${nm(i)} にセッションを開始しました`; },
  stopInst(id) { need("ec2:StopInstances"); stopInst(instOf(id)); return "停止しました（パブリック IP は手放されます。EBS は残り課金されます）"; },
  startInst(id) { need("ec2:StartInstances"); startInst(instOf(id)); return "開始しました"; },
  rebootInst(id) { const i = instOf(id); if (A.m[i.id]) bootUp(A.m[i.id]); logEvent("RebootInstances", label(i)); return "再起動しました"; },
  termInst(id) { need("ec2:TerminateInstances"); const i = instOf(id); termInst(i, "手動で終了"); if (i.asg) { const g = A.asgs.find((x) => x.name === i.asg); if (g) { asgReconcile(g, false); A.track.asgReplaced = true; return `終了しました。${g.name} が台数を保つため、新しいインスタンスを起動しました`; } } return "終了しました（ルートボリュームも削除されます）"; },
  delVol(id) { OPS.delVol(id); return "ボリュームを削除しました"; },
  tg() { const f = F("tg"); const t = OPS.tg({ name: f.name, vpc: f.vpc || defVpc(), port: f.port, path: f.path }); A.ui.f.tg = {}; return `ターゲットグループ ${t.name} を作成しました`; },
  register(a, el) { const [t, i] = a.split("|"); OPS.register(t, i, el.checked); return el.checked ? "ターゲットを登録しました" : "登録を解除しました"; },
  delTg(id) { OPS.delTg(id); return "削除しました"; },
  alb() { const f = F("alb"); const a = OPS.alb({ name: f.name, scheme: f.scheme, vpc: f.vpc || defVpc(), subnets: f.subnets || [], sgs: f.sgs || [], tg: f.tg }); A.ui.f.alb = {}; return `ALB ${a.name} を作成しました。DNS 名 ${a.dns}`; },
  delAlb(id) { OPS.delAlb(id); return "ロードバランサーを削除しました"; },
  browse(url) { A.ws = "browser"; A.ui.url = url; browserGo(url); },
  asg() { const f = F("asg"); const g = OPS.asg({ ...f, subnets: f.subnets || [] }); A.ui.f.asg = {}; return `Auto Scaling グループ ${g.name} を作成しました（${asgInstances(g).length} 台を起動）`; },
  asgUpdate(n) { const f = F("asgu_" + n); OPS.asgUpdate(n, { min: +f.min, desired: +f.desired, max: +f.max }); return "容量を更新しました"; },
  delAsg(n) { OPS.delAsg(n); return "Auto Scaling グループを削除しました"; },
  dbsg() { const f = F("dbsg"); OPS.dbsg({ name: f.name, vpc: f.vpc || defVpc(), subnets: f.subnets || [] }); A.ui.f.dbsg = {}; return "DB サブネットグループを作成しました"; },
  rds() { const f = F("rds"); need("rds:CreateDBInstance"); const r = newRds({ id: f.id, cls: f.cls || "db.t4g.micro", multiAz: f.multiAz !== false, sng: f.sng, sgs: f.sgs || [], public: f.public === "yes", user: f.user || "admin", pw: f.pw, managedPw: !!f.managedPw, dbName: f.dbName, storage: +f.storage || 20, backup: +f.backup, delProt: f.delProt !== false }); A.ui.f.rds = {}; return `データベース ${r.id} を作成しました（演習なので数秒。本物は 10 分ほどかかります）`; },
  rdsFailover(id) { rdsFailover(A.rds.find((r) => r.id === id)); return "フェイルオーバーしました。エンドポイント名は同じまま、つながる先が別の AZ に切り替わりました"; },
  rdsProt(id) { const r = A.rds.find((x) => x.id === id); r.delProt = !r.delProt; return `削除保護を${r.delProt ? "有効" : "無効"}にしました`; },
  delRds(id) { OPS.delRds(id, true); return "データベースを削除しました（最終スナップショットを作成）"; },
  bucket(n) { A.ui.bucket = n; },
  bucketNew() { const b = OPS.bucket((F("bkt").name || "").trim()); A.ui.bucket = b.name; A.ui.f.bkt = {}; return `バケット ${b.name} を作成しました`; },
  upload(a) { const [b, k] = a.split("|"); const s = SAMPLE_FILES[k]; OPS.upload(b, k, s.size, s.body); if (k === "index.html") A.s3.find((x) => x.name === b).site = A.s3.find((x) => x.name === b).site || !MYB() || MYB().name !== b; return `${k} をアップロードしました`; },
  emptyBucket(b) { A.s3.find((x) => x.name === b).objects = []; return "バケットを空にしました"; },
  versioning(b) { const x = A.s3.find((y) => y.name === b); x.versioning = x.versioning === "有効" ? "停止" : "有効"; return `バージョニング：${x.versioning}`; },
  website(b) { const x = A.s3.find((y) => y.name === b); x.website = !x.website; return x.website ? "静的ウェブサイトホスティングを有効にしました（公開するにはブロックパブリックアクセスを外し、公開ポリシーが必要）" : "無効にしました"; },
  bpa(a, el) { const [b, k] = a.split("|"); OPS.bpa(b, k, el.checked); return el.checked ? "ブロックを有効にしました" : "ブロックを解除しました（公開されうる状態に注意）"; },
  putPolicy(b) { OPS.putPolicy(b, F("pol_" + b).txt || ""); return "バケットポリシーを保存しました"; },
  pastePolicy(b) { F("pol_" + b).txt = A.ui.clip; },
  pubPolicy(b) { F("pol_" + b).txt = JSON.stringify({ Version: "2012-10-17", Statement: [{ Sid: "PublicRead", Effect: "Allow", Principal: "*", Action: "s3:GetObject", Resource: `arn:aws:s3:::${b}/*` }] }, null, 2); },
  lifecycle(b) { const f = F("lc"); const x = A.s3.find((y) => y.name === b); x.lifecycle.push({ name: f.name || "rule-" + (x.lifecycle.length + 1), glacierDays: +f.glacierDays || 0, noncurrentDays: +f.noncurrentDays || 0 }); return "ライフサイクルルールを作成しました"; },
  delBucket(b) { OPS.delBucket(b); A.ui.bucket = ""; return "バケットを削除しました"; },
  cf() { const f = F("cf"); const d = OPS.dist({ origin: f.origin, oac: f.oac !== false, root: (f.root || "").trim(), waf: f.waf }); A.ui.f.cf = {}; return `ディストリビューション ${d.domain} を作成しました${d.oac ? "。S3 バケットポリシーの更新が必要です（下の案内）" : ""}`; },
  copyPolicy(id) { A.ui.clip = OPS.cfPolicyText(find("cf", id)); try { navigator.clipboard.writeText(A.ui.clip); } catch (e) { /* 演習用の貼り付けボタンでも使える */ } return "ポリシーをコピーしました。S3 のバケットポリシーに貼り付けます"; },
  goBucket(b) { A.page = "s3"; A.ui.bucket = b; },
  disableDist(id) { OPS.disableDist(id); return "無効化しました（本物はデプロイに数分かかります）"; },
  delDist(id) { OPS.delDist(id); return "削除しました"; },
  alarm() { const f = F("alarm"); const [k, v] = (f.target || ":").split(":"); OPS.alarm({ name: f.name, metric: f.metric, asg: k === "asg" ? v : "", inst: k === "i" ? v : "", th: f.th, periods: f.periods, topic: f.topic }); A.ui.f.alarm = {}; return "アラームを作成しました"; },
  topic() { OPS.topic(F("topic").name); A.ui.f.topic = {}; return "トピックを作成しました"; },
  subscribe(t) { OPS.subscribe(t, F("sub_" + t).ep); return "サブスクリプションを作成しました。確認メールのリンクを押すまで「確認保留中」です（受信箱）"; },
  plan() { const f = F("plan"); OPS.plan({ name: f.name, retain: f.retain, tag: f.tag, resources: f.resources || [] }); A.ui.f.plan = {}; return "バックアッププランを作成しました"; },
  backupNow(n) { const r = backupRun(A.backup.plans.find((p) => p.name === n), "オンデマンド"); return r.length ? `バックアップを実行しました（${r.length} 件）` : "対象のリソースがありません"; },
  delPoint(id) { A.backup.points = A.backup.points.filter((x) => x.id !== id); return "復旧ポイントを削除しました"; },
  iacGen() { A.ui.iac = iacTemplate("prod-vpc"); A.track.iacGen = true; return "テンプレートを生成しました"; },
  stack() { const f = F("stack"); const s = stackCreate((f.name || "").trim(), (f.env || "stg").trim(), (f.cidr || "").trim()); return `スタック ${s.name} を作成しました（${s.res.length} 個のリソース）`; },
  stackDel(n) { stackDelete(n); return "スタックを削除しました"; },
  cloudshell() { if (!A.m.cloudshell) A.m.cloudshell = newCloudShell(); A.m.cloudshell.user = "cloudshell-user"; A.ws = "term"; A.termMid = "cloudshell"; A.track.cloudshell = true; },
  mailAct(id) { const ml = A.mail.find((x) => x.id === id); if (!ml || !ml.action) return; const [k, t, ep] = ml.action.split(":"); if (k === "confirm") { OPS.confirm(t, ep); ml.done = true; return "購読を確認しました"; } },
  mailOpen(id) { const ml = A.mail.find((x) => x.id === id); ml.read = true; A.ui.mail = A.ui.mail === id ? "" : id; },
  tick(m) { tick(+m); return `時間を ${+m >= 1440 ? "1 日" : m + " 分"} 進めました（${nowStr()}）`; },
  go() { browserGo(A.ui.url || ""); },
  browseQuick(u) { A.ui.url = u; browserGo(u); },
};
const CA2 = {
  userGroup(u, g) { if (g) OPS.userGroup(u, g, true); return `${u} を ${g} に追加しました`; },
  attachIgw(id, v) { if (v) OPS.attachIgw(id, v); return "VPC にアタッチしました"; },
};
// ---- ブラウザ（インターネット側からアクセス） ----
function browserGo(url) {
  const u = String(url || "").trim(); if (!u) return;
  const r = inetHttp(u);
  A.ui.resp = { url: u, ...r, at: nowStr() };
  const host = u.replace(/^https?:\/\//, "").split(/[/:]/)[0];
  if (r.code === 200 && A.albs.some((a) => a.dns === host && a.name === "web-alb")) A.track.albOk = Date.now();
  if (r.code === 200 && A.cf.some((d) => d.domain === host)) A.track.cfOk = true;
  if (r.code === 403 && /\.s3[.-]/.test(host)) A.track.s3Direct403 = true;
}
function renderBrowser() {
  const r = A.ui.resp; const quick = [...A.albs.map((a) => ["ALB " + a.name, "http://" + a.dns]), ...A.cf.map((d) => ["CloudFront", "https://" + d.domain]), ...A.s3.filter((b) => !b.system).map((b) => ["S3 直接 " + b.name, `https://${b.name}.s3.ap-northeast-1.amazonaws.com/index.html`]), ...A.instances.filter((i) => pubIpOf(i)).map((i) => ["EC2 " + nm(i), "http://" + pubIpOf(i)])];
  const text = r && r.body ? String(r.body).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : "";
  return `<div class="browser"><div class="bbar"><span class="lock">インターネットの利用者（203.0.113.50）として開く</span><form id="bform" class="burl"><label class="sr" for="burl">URL</label><input id="burl" data-ui="url" value="${esc(A.ui.url || "")}" placeholder="http://web-alb-….elb.amazonaws.com" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="submit" class="btn pri">開く</button></form></div>
  <div class="chips">${quick.map(([l, u]) => `<button type="button" class="chip" data-act="browseQuick" data-arg="${esc(u)}">${esc(l)}</button>`).join("") || '<span class="muted">ALB・CloudFront・S3 を作ると、ここに近道が出ます</span>'}</div>
  ${r ? `<div class="bres"><div class="bstat">${r.e ? pill("接続できません", "ng") : pill(`HTTP ${r.code}`, r.code === 200 ? "ok" : "ng")} <code>${esc(r.url)}</code>${r.server ? ` <span class="muted">Server: ${esc(r.server)}</span>` : ""}${r.target ? ` <span class="muted">応答したターゲット：${esc(nm(instOf(r.target)))}</span>` : ""}</div>${r.e ? `<p class="berr">${esc(r.e)}</p>` : `<div class="bview">${esc(text) || "（空のページ）"}</div><details><summary>HTML を見る</summary><pre class="code">${esc(r.body || "")}</pre></details>`}${r.why ? `<p class="note">${esc(r.why)}</p>` : ""}</div>` : '<p class="muted">ALB の DNS 名や CloudFront のドメインを入れて、外から見えるかを確かめます。</p>'}</div>`;
}
// ---- 受信箱 ----
function renderMail() {
  return `<div class="mail"><h2>受信箱（ops@example.com・練習用）</h2>${A.mail.length ? `<ul class="mlist2">${A.mail.map((m) => `<li class="${m.read ? "" : "unread"}"><button type="button" class="mrow" data-act="mailOpen" data-arg="${m.id}"><b>${esc(m.subject)}</b><span>${m.at}</span></button>${A.ui.mail === m.id ? `<div class="mbody"><pre>${esc(m.body)}</pre>${m.action ? (m.done ? pill("確認済み", "ok") : btn("mailAct", "Confirm subscription（購読を確認）", { pri: true, arg: m.id })) : ""}</div>` : ""}</li>`).join("")}</ul>` : '<p class="muted">メールはまだありません。SNS の購読確認、CloudWatch アラーム、Budgets の通知がここに届きます。</p>'}</div>`;
}
// ---- 構成図 ----
function renderDiagram() {
  const v = PV() || A.vpcs.find((x) => !x.def) || A.vpcs[0];
  const subs = A.subnets.filter((s) => s.vpc === v.id);
  const azs = [...new Set(subs.map((s) => s.az))].sort(); if (!azs.length) azs.push("ap-northeast-1a");
  const tier = (s) => (subnetPublic(s.id) ? 0 : lookup(rtOf(s.id), "8.8.8.8") ? 1 : /db/.test(s.name) ? 2 : 1 + (/db/.test(s.name) ? 1 : 0));
  const rows = [0, 1, 2].filter((t) => subs.some((s) => tier(s) === t)); if (!rows.length) rows.push(0);
  const W = 760, colW = (W - 120) / azs.length, top = 150, rowH = 150;
  const H = top + rows.length * rowH + 40;
  const pos = {}; let svg = "";
  const box = (x, y, w, h, cls, t1, t2) => `<g class="${cls}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/><text x="${x + w / 2}" y="${y + 17}" class="t1">${esc(t1)}</text>${t2 ? `<text x="${x + w / 2}" y="${y + 31}" class="t2">${esc(t2)}</text>` : ""}</g>`;
  svg += `<rect x="10" y="60" width="${W - 20}" height="${H - 70}" rx="10" class="vpcbox"/><text x="24" y="80" class="lbl">${esc(v.name || "VPC")}（${v.cidr}）</text>`;
  azs.forEach((az, k) => { svg += `<rect x="${100 + k * colW}" y="90" width="${colW - 12}" height="${H - 110}" rx="8" class="azbox"/><text x="${106 + k * colW}" y="106" class="lbl2">${az}</text>`; });
  const g = igwOfVpc(v.id); svg += `<g class="cloud"><rect x="${W / 2 - 70}" y="6" width="140" height="30" rx="15"/><text x="${W / 2}" y="26" class="t1">インターネット</text></g>`;
  if (g) svg += box(W / 2 - 55, 48, 110, 26, "igw", "IGW", "") + `<line x1="${W / 2}" y1="36" x2="${W / 2}" y2="48" class="ln"/>`;
  rows.forEach((t, ri) => { const y = top + ri * rowH - 30; svg += `<text x="20" y="${y + 60}" class="tier">${["パブリック", "プライベート（アプリ）", "プライベート（DB）"][t]}</text>`;
    azs.forEach((az, k) => { const s = subs.find((x) => x.az === az && tier(x) === t); if (!s) return; const x = 104 + k * colW; svg += `<rect x="${x}" y="${y}" width="${colW - 20}" height="${rowH - 16}" rx="6" class="sn t${t}"/><text x="${x + 8}" y="${y + 16}" class="lbl3">${esc(s.name || s.id)}　${s.cidr}</text>`; pos[s.id] = { x, y, w: colW - 20, n: 0 }; }); });
  const place = (sid, w = 108) => { const p = pos[sid]; if (!p) return null; const x = p.x + 8 + p.n * (w + 8); p.n++; return { x, y: p.y + 26, w }; };
  const albPts = [];
  for (const a of A.albs.filter((x) => x.vpc === v.id)) { const ps = a.subnets.map((s) => pos[s]).filter(Boolean); if (!ps.length) continue; const x1 = Math.min(...ps.map((p) => p.x)) + 8, x2 = Math.max(...ps.map((p) => p.x + p.w)) - 8; const y = ps[0].y + rowH - 60; svg += box(x1, y, x2 - x1, 26, "alb", "ALB " + a.name, ""); if (g) svg += `<line x1="${W / 2}" y1="74" x2="${W / 2}" y2="${y}" class="ln"/>`; albPts.push({ a, x: (x1 + x2) / 2, y: y + 26 }); }
  for (const n of A.nats.filter((x) => x.vpc === v.id && x.subnet)) { const p = place(n.subnet, 100); if (p) svg += box(p.x, p.y, p.w, 36, "nat", "NAT", n.ip); }
  const ip = {};
  for (const i of A.instances.filter((x) => x.vpc === v.id && x.state === "running")) { const p = place(i.subnet); if (!p) continue; const tg = A.tgs.find((t) => t.targets.includes(i.id)); const h = tg ? tgHealth(tg, i.id).state : ""; svg += box(p.x, p.y, p.w, 36, "ec2 " + h, nm(i).slice(0, 14), i.privateIp); ip[i.id] = p; }
  for (const r of A.rds.filter((x) => x.vpc === v.id)) { const p = place(r.subnet, 118); if (p) svg += box(p.x, p.y, p.w, 36, "rds", "RDS（プライマリ）", r.id); if (r.multiAz) { const sb = A.dbsgs.find((x) => x.name === r.sng).subnets.find((s) => sub(s).az === r.standbyAz); const q = place(sb, 118); if (q) svg += box(q.x, q.y, q.w, 36, "rds sb", "RDS（スタンバイ）", r.id); } }
  for (const ap of albPts) { const tg = A.tgs.find((t) => t.id === ap.a.listeners[0].tg); if (tg) tg.targets.forEach((t) => { const p = ip[t]; if (p) svg += `<line x1="${ap.x}" y1="${ap.y}" x2="${p.x + p.w / 2}" y2="${p.y}" class="ln ${tgHealth(tg, t).state}"/>`; }); }
  const ext = [...A.s3.filter((b) => !b.system).map((b) => "S3 " + b.name), ...A.cf.map((d) => "CloudFront " + d.domain.slice(0, 14) + "…")];
  return `<div class="diag"><h2>構成図（いまの状態から自動で描いています）</h2><div class="scroll"><svg viewBox="0 0 ${W} ${H}" class="dsvg" role="img" aria-label="VPC の構成図">${svg}</svg></div>
  <p class="legend"><span class="lg ok"></span>healthy のターゲット <span class="lg ng"></span>unhealthy <span class="lg t0"></span>パブリックサブネット <span class="lg t1"></span>プライベートサブネット</p>
  ${ext.length ? `<p class="muted">VPC の外（リージョンのサービス）：${ext.map(esc).join("・")}</p>` : ""}${A.vpcs.length > 1 ? `<p class="muted">ほかの VPC：${A.vpcs.filter((x) => x !== v).map((x) => esc((x.name || (x.def ? "デフォルト VPC" : x.id)) + "（" + x.cidr + "）")).join("・")}</p>` : ""}</div>`;
}
