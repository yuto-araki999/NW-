// ===== ミッション =====
const PW = "jp1pass", NNMPW = "nnmpass";
const AGTS = ["ap01", "ap02", "db01"];
const ALLSV = ["jp1mgr01", "ap01", "ap02", "db01", "nnmi01"];
const MGR_PORTS = [20098, 20099, 20238, 20240, 20241, 20242, 20243, 20244, 20245, 20246, 20115, 20305, 20306, 20600, 20702, 20703, 22285, 22286, 22350, 20358];
const AGT_PORTS = [20098, 20238, 20242, 20306, 20600];
const NNM_PORTS = [20098, 20238, 20306, 20600, 80];
const MGR_FW = ["20098-20099", "20238-20246", "20115", "20305-20306", "20600", "20702-20703", "22285-22286", "22350", "20358"];
const AGT_FW = ["20098", "20238", "20242", "20306", "20600"];
const NNM_FW = ["20098", "20238", "20306", "20600", "80"];
const fwCmds = (L) => [...L.map((p) => `firewall-cmd --permanent --add-port=${p}/tcp`), "firewall-cmd --reload"];
const UMAP = "/etc/opt/jp1base/conf/user_acl/jp1BsUmap.conf", ULEVEL = "/etc/opt/jp1base/conf/user_acl/JP1_UserLevel";
const M = (id) => S.m[id];
const sOK = (f) => { try { return !!f(); } catch (e) { return false; } };
function doOp(f) { try { return { ok: true, r: f() }; } catch (e) { return { ok: false, e: e.message }; } }
function bad(t) { throw new Error(t); }
function runAuto(m, cmd, ans = []) { m.history.push(cmd); m.user = "root"; let r = shell(m, cmd), k = 0; while (r && r.prompt) r = r.prompt.fn(ans[k++] ?? PW); return r; }
function sh(id, cmds, ans) { for (const c of cmds) { const r = runAuto(M(id), c, ans); if (r && r.c && !/firewall-cmd|ALREADY/.test(c)) console.warn(id, c, r.e); } }
const fwOk = (id, L) => L.every((p) => fwAllows(M(id), p, "10.10.10.11") && (M(id).fw.perm.ports.length ? true : true));
const fwPermOk = (id, L) => L.every((p) => { const z = M(id).fw.perm; return z.ports.some((q) => { const [r, pr] = q.split("/"); const [a, b] = r.split("-").map(Number); return pr === "tcp" && (b ? p >= a && p <= b : p === a); }); });
const baseUp = (id) => has(M(id), "base") && J(M(id)).base.run;
const authOk = (id) => sOK(() => J(M(id)).base.authSrv && J(M(id)).base.authSrv[0] === "jp1mgr01" && authReach(M(id), "jp1mgr01").ok);
const ajsRun = (id) => sOK(() => (id === "jp1mgr01" ? J(M(id)).ajs.run : J(M(id)).ajsagt.run));
const NET = "/SALES/DAILY_SALES", ORD = "/SALES/ORDER_IMPORT";
const lastGen = (p) => gensOf(p).filter((g) => JST_DONE.includes(g.st)).slice(-1)[0] || null;
const evOnMgr = (f) => sOK(() => J(MGR()).base.evdb.some(f));
const agtOk = (n, h) => sOK(() => { const a = AJS(); if (!a.agents[n] || a.agents[n].host !== h) return false; const c = tcpConnect(MGR(), h, 20242); return c.ok && J(c.dst).ajsagt && J(c.dst).ajsagt.run; });
const DAILY_JOBS = [
  { name: "EXTRACT", ty: "uj", agent: "AP01", script: "/opt/batch/extract.sh", prev: [] },
  { name: "AGGREGATE", ty: "uj", agent: "AP02", script: "/opt/batch/aggregate.sh", prev: ["EXTRACT"] },
  { name: "REPORT", ty: "uj", agent: "AP01", script: "/opt/batch/report.sh", prev: ["AGGREGATE"] },
  { name: "BACKUP", ty: "uj", agent: "DB01", script: "/opt/batch/backup_db.sh", prev: [] },
];
const ORD_JOBS = [
  { name: "WAIT_ORDER", ty: "flwj", agent: "AP01", file: "/data/in/order.csv", prev: [] },
  { name: "IMPORT", ty: "uj", agent: "AP01", script: "/opt/batch/import.sh", prev: ["WAIT_ORDER"] },
  { name: "RECOVER", ty: "ruj", agent: "AP01", script: "/opt/batch/notify_fail.sh", prev: ["IMPORT"] },
];
const jobOk = (net, want) => sOK(() => { const u = unitAt(net); return want.every((w) => { const j = u.jobs.find((q) => q.name === w.name); return j && j.ty === w.ty && (j.agent || u.agent) === w.agent && (w.ty === "flwj" ? j.file === w.file : j.script === w.script) && w.prev.every((p) => (j.prev || []).includes(p)) && (j.prev || []).length === w.prev.length; }); });
function defineNet(net, jobs) { if (!unitAt("/SALES")) ajsNewGroup("/SALES", "営業部の業務"); if (!unitAt(net)) ajsNewNet(net, ""); const u = unitAt(net); for (const w of jobs) { u.jobs = u.jobs.filter((q) => q.name !== w.name); u.jobs.push({ params: "", user: "", warnTh: "", errTh: "", file: "", script: "", ...clone(w) }); } }
// 時間を進めながら、条件がそろうのを待つ（自動解答用）
function waitFor(f, maxMin = 600) { for (let i = 0; i < maxMin && !sOK(f); i++) tick(60); }
function pfmTable() { const p = PFM(); return p && Object.entries(p.tables).find(([n, t]) => !t.tmpl && t.jp1 && t.alarms.some((a) => a.metric === "cpu" && a.on && a.err <= 95)); }

const MISSIONS = [
  // ---------- 準備 ----------
  { id: "B-1", group: "準備（インストールと通信）", title: "マネージャーに JP1 の製品を入れる", mid: "jp1mgr01",
    why: "JP1 は「マネージャー」と「エージェント」に分けて入れます。jp1mgr01 には、ジョブを管理する JP1/AJS3 - Manager、イベントを集めて監視する JP1/IM3 - Manager、性能を集める JP1/PFM - Manager と Web Console を入れます。どの製品も土台として JP1/Base を使います（PFM は単独でも動く製品です）。",
    story: "あなたは新しい基幹システムの運用基盤を任されました。サーバーは 5 台、OS（RHEL 9）は入っていますが、JP1 はこれからです。",
    goals: [
      { t: "JP1/Base をインストールした", f: () => has(M("jp1mgr01"), "base") },
      { t: "JP1/AJS3 - Manager をインストールした", f: () => has(M("jp1mgr01"), "ajsm") },
      { t: "JP1/IM3 - Manager をインストールした", f: () => has(M("jp1mgr01"), "imm") },
      { t: "JP1/PFM - Manager と PFM - Web Console をインストールした", f: () => has(M("jp1mgr01"), "pfmm") && has(M("jp1mgr01"), "pfmwc") },
      { t: "（任意）マネージャー自身の性能も見るため PFM - Agent Option for Platform も入れた", f: () => has(M("jp1mgr01"), "pfmu"), opt: true },
    ],
    hints: ["提供媒体は /media/jp1 にあります。cat /media/jp1/README.txt で手順を確認します。", "インストーラーは root で /media/jp1/X64LIN/setup /media/jp1 を実行し、表示された番号を , 区切りで入れます。", "PFM - Manager と PFM - Base は同じホストに入れられません（Manager に Base の機能が含まれます）。", "本物では、インストール後に /opt/jp1base/bin などへ PATH を通すか、フルパスでコマンドを実行します。演習環境ではコマンド名だけで動きます。"],
    cmds: ["cat /media/jp1/README.txt", "/media/jp1/X64LIN/setup /media/jp1", "1,2,4,5,6,8"], cmdsNote: "setup のあとに番号の入力を求められます",
    solve() { sh("jp1mgr01", ["/media/jp1/X64LIN/setup /media/jp1"], ["1,2,4,5,6,8"]); } },
  { id: "B-2", group: "準備（インストールと通信）", title: "業務サーバーにエージェントの製品を入れる", mid: "ap01", needs: ["B-1"],
    why: "ジョブを実際に動かすサーバー（ap01・ap02・db01）には、JP1/AJS3 - Agent と JP1/Base を入れます。性能を集めるために PFM - Base と PFM - Agent Option for Platform も入れます。マネージャーにはジョブの定義と予定を、エージェントには実行だけを任せるのが基本の形です。",
    goals: AGTS.map((h) => ({ t: `${h} に JP1/Base・AJS3 - Agent・PFM - Base・PFM - Agent Option for Platform を入れた`, f: () => ["base", "ajsa", "pfmb", "pfmu"].every((k) => has(M(h), k)) })),
    hints: ["ターミナル上部のボタンでサーバーを切り替えます。3 台とも同じ作業です。", "番号は 1（Base）・3（AJS3 - Agent）・7（PFM - Base）・8（Agent Option for Platform）です。", "AJS3 - Manager と AJS3 - Agent は同じホストに入れません（Manager は自分自身でもジョブを実行できます）。"],
    cmds: ["/media/jp1/X64LIN/setup /media/jp1", "1,3,7,8"],
    solve() { for (const h of AGTS) sh(h, ["/media/jp1/X64LIN/setup /media/jp1"], ["1,3,7,8"]); } },
  { id: "B-3", group: "準備（インストールと通信）", title: "ネットワーク監視サーバーに NNMi を入れる", mid: "nnmi01", needs: ["B-1"],
    why: "スイッチやファイアウォールの監視には JP1/NNMi（Network Node Manager i）を使います。NNMi が見つけた障害（インシデント）を JP1/IM に送るため、JP1/IM3 - Event Gateway for Network Node Manager i と JP1/Base も一緒に入れます。",
    goals: [
      { t: "nnmi01 に JP1/Base を入れた", f: () => has(M("nnmi01"), "base") },
      { t: "nnmi01 に JP1/NNMi を入れた（system アカウントのパスワードを設定）", f: () => has(M("nnmi01"), "nnmi") },
      { t: "nnmi01 に JP1/IM3 - EG for NNMi を入れた", f: () => has(M("nnmi01"), "imeg") },
    ],
    hints: ["番号は 1（Base）・9（NNMi）・10（EG for NNMi）。NNMi を入れるときに、Web 画面へログインする system ユーザーのパスワードを決めます（6 文字以上）。", "EG for NNMi は、NNMi と JP1/Base の両方が前提です。"],
    cmds: ["/media/jp1/X64LIN/setup /media/jp1", "1,9,10", NNMPW],
    solve() { sh("nnmi01", ["/media/jp1/X64LIN/setup /media/jp1"], ["1,9,10", NNMPW]); } },
  { id: "B-4", group: "準備（インストールと通信）", title: "ファイアウォールで JP1 のポートを開ける", mid: "jp1mgr01", needs: ["B-2", "B-3"],
    why: "RHEL は firewalld で、初期状態では SSH などしか受け付けません。JP1 は製品ごとに決まったポート番号で通信します。どの向きで、どのポートを使うかを把握しておくと、つながらないときの切り分けが速くなります。",
    goals: [
      { t: `jp1mgr01：イベント 20098・認証 20240・AJS3 20241〜20246・IM 20115/20305/20702/20703・PFM 22285/22286/22350/20358 などを許可した`, f: () => fwPermOk("jp1mgr01", MGR_PORTS) && fwOk("jp1mgr01", MGR_PORTS) },
      { t: "ap01・ap02・db01：イベント 20098・コマンド実行 20238・ジョブ実行 20242・IM 構成管理 20306/20600 を許可した", f: () => AGTS.every((h) => fwPermOk(h, AGT_PORTS) && fwOk(h, AGT_PORTS)) },
      { t: "nnmi01：20098・20238・20306・20600 と、NNMi の Web 画面 80 を許可した", f: () => fwPermOk("nnmi01", NNM_PORTS) && fwOk("nnmi01", NNM_PORTS) },
    ],
    hints: ["firewall-cmd --permanent --add-port=20241-20246/tcp のように範囲でも指定できます。--permanent のあと firewall-cmd --reload で反映します。", "向きの例：エージェント → マネージャー 20098（イベント転送）・20243（ジョブ終了の通知）、マネージャー → エージェント 20242（ジョブの投入）・20238（自動アクション）。", "本物の現場では、送信元の IP アドレスも絞る（リッチルールや FW 装置）のが一般的です。"],
    cmds: [...fwCmds(MGR_FW), "firewall-cmd --list-ports"], cmdsNote: "jp1mgr01 の分。ap01・ap02・db01 は 20098・20238・20242・20306・20600、nnmi01 は 20098・20238・20306・20600・80 を開けます",
    solve() { sh("jp1mgr01", fwCmds(MGR_FW)); for (const h of AGTS) sh(h, fwCmds(AGT_FW)); sh("nnmi01", fwCmds(NNM_FW)); } },
  // ---------- JP1/Base ----------
  { id: "S-1", group: "JP1/Base（認証とユーザー）", title: "認証サーバを作り、JP1 ユーザーを登録する", mid: "jp1mgr01", needs: ["B-1"],
    why: "JP1 では、画面にログインする人やジョブを登録する人を「JP1 ユーザー」で管理します。JP1 ユーザーの名前・パスワード・権限は「認証サーバ」が一元管理し、ふつうはマネージャーが認証サーバを兼ねます。",
    goals: [
      { t: "jp1mgr01 で JP1/Base を起動した", f: () => baseUp("jp1mgr01") },
      { t: "認証サーバを jp1mgr01 に設定した（jbssetusrsrv）", f: () => isAuthServer(M("jp1mgr01")) },
      { t: `JP1 ユーザー jp1admin を登録した（パスワードは例として ${PW}）`, f: () => !!J(M("jp1mgr01")).base.users.jp1admin },
      { t: "jp1admin に JP1_AJS_Admin と JP1_Console_Admin を与えて反映した（JP1_UserLevel → jbsaclreload）", f: () => sOK(() => levelsOf(M("jp1mgr01"), "jp1admin").includes("JP1_AJS_Admin") && levelsOf(M("jp1mgr01"), "jp1admin").includes("JP1_Console_Admin")) },
      { t: "（任意）オペレーター用の ope01 に JP1_AJS_Operator・JP1_Console_Operator を与えた", f: () => sOK(() => J(M("jp1mgr01")).base.users.ope01 && levelsOf(M("jp1mgr01"), "ope01").includes("JP1_AJS_Operator")), opt: true },
    ],
    hints: ["起動は /etc/opt/jp1base/jbs_start。状態は jbs_spmd_status で見ます。", "認証サーバはホスト名で指定します（IP アドレスは不可）。", "権限は /etc/opt/jp1base/conf/user_acl/JP1_UserLevel に「ユーザー名:資源グループ=権限,権限」の形で書きます。* はすべての資源グループです。", "書いたら jbsaclreload で反映し、jbslistacl で確認します。"],
    cmds: ["/etc/opt/jp1base/jbs_start", "jbssetusrsrv jp1mgr01", "jbsadduser jp1admin", `echo "jp1admin:*=JP1_AJS_Admin,JP1_Console_Admin" >> ${ULEVEL}`, "jbsaclreload", "jbslistacl"],
    solve() { sh("jp1mgr01", ["/etc/opt/jp1base/jbs_start", "jbssetusrsrv jp1mgr01", "jbsadduser -p " + PW + " jp1admin", "jbsadduser -p " + PW + " ope01", `echo "jp1admin:*=JP1_AJS_Admin,JP1_Console_Admin" >> ${ULEVEL}`, `echo "ope01:*=JP1_AJS_Operator,JP1_Console_Operator" >> ${ULEVEL}`, "jbsaclreload"]); } },
  { id: "S-2", group: "JP1/Base（認証とユーザー）", title: "ほかのサーバーの JP1/Base を起動し、認証サーバを指す", mid: "ap01", needs: ["S-1", "B-4"],
    why: "エージェント側の JP1/Base も、どの認証サーバに問い合わせるかを知っている必要があります。JP1 ユーザーは認証サーバにだけ登録し、各サーバーには登録しません。",
    goals: [...AGTS, "nnmi01"].map((h) => ({ t: `${h}：JP1/Base を起動し、認証サーバ jp1mgr01 に接続できる`, f: () => baseUp(h) && authOk(h) })),
    hints: ["jbssetusrsrv jp1mgr01 で指定し、jbslistsrv で「稼働中」と出るか確認します。", "「接続できません」なら、jp1mgr01 の 20240/tcp（認証）がファイアウォールで開いているかを確認します。"],
    cmds: ["/etc/opt/jp1base/jbs_start", "jbssetusrsrv jp1mgr01", "jbslistsrv"],
    solve() { for (const h of [...AGTS, "nnmi01"]) sh(h, ["/etc/opt/jp1base/jbs_start", "jbssetusrsrv jp1mgr01"]); } },
  { id: "S-3", group: "JP1/Base（認証とユーザー）", title: "ユーザーマッピングで OS ユーザーに結びつける", mid: "ap01", needs: ["S-2"],
    why: "ジョブは最終的に、実行先の OS ユーザーの権限で動きます。「マネージャーから来た JP1 ユーザー jp1admin は、このサーバーでは OS ユーザー batch として動かす」という対応表がユーザーマッピングです。実行するサーバーごとに設定します。",
    goals: [
      ...AGTS.map((h) => ({ t: `${h}：jp1admin（要求元 jp1mgr01）を OS ユーザー batch にマッピングした`, f: () => sOK(() => mapUser(M(h), "jp1admin", "jp1mgr01").os === "batch") })),
      { t: "jp1mgr01：jp1admin を root にマッピングした（View のログインや自動アクションで使う）", f: () => sOK(() => mapUser(M("jp1mgr01"), "jp1admin", "jp1mgr01").ok) },
    ],
    hints: ["/etc/opt/jp1base/conf/user_acl/jp1BsUmap.conf に「JP1ユーザー:要求元ホスト:OSユーザー」の形で書き、jbsmkumap で反映、jbsgetumap で確認します。", "業務サーバーには、ジョブ実行用の OS ユーザー batch がすでに作られています（id batch で確認）。", "本物では、ジョブを root で動かすのは避け、業務ごとの OS ユーザーを使うのが一般的です。"],
    cmds: [`echo "jp1admin:jp1mgr01:batch" >> ${UMAP}`, "jbsmkumap", "jbsgetumap"], cmdsNote: "ap01・ap02・db01 で実行します。jp1mgr01 では jp1admin:*:root を書きます",
    solve() { for (const h of AGTS) sh(h, [`echo "jp1admin:jp1mgr01:batch" >> ${UMAP}`, "jbsmkumap"]); sh("jp1mgr01", [`echo "jp1admin:*:root" >> ${UMAP}`, `echo "ope01:*:root" >> ${UMAP}`, "jbsmkumap"]); } },
  // ---------- JP1/AJS3 ----------
  { id: "J-1", group: "JP1/AJS3（ジョブ管理）", title: "AJS3 を起動し、サーバー起動時に自動で上がるようにする", mid: "jp1mgr01", needs: ["S-3"],
    why: "JP1/AJS3 は、インストール直後は自動起動しない設定です。夜間の再起動などで止まったままだと、予定のジョブが動きません。起動スクリプトのコメントを外して自動起動にします。",
    goals: [
      { t: "jp1mgr01 の JP1/AJS3 - Manager を起動した", f: () => ajsRun("jp1mgr01") },
      { t: "jp1mgr01 の /etc/opt/jp1ajs2/jajs_start のコメントを外した", f: () => autoLine(M("jp1mgr01"), "/etc/opt/jp1ajs2/jajs_start") },
      ...AGTS.map((h) => ({ t: `${h} の JP1/AJS3 - Agent を起動し、自動起動にした`, f: () => ajsRun(h) && autoLine(M(h), "/etc/opt/jp1ajs2/jajs_start") })),
    ],
    hints: ["手動の起動は jajs_spmd、状態は jajs_spmd_status。JP1/Base が先に起動している必要があります。", "vi /etc/opt/jp1ajs2/jajs_start で、#/opt/jp1ajs2/bin/jajs_spmd の行の # を消します（sed でも可）。", "停止は逆順（AJS3 → Base）です。"],
    cmds: ["sed -i 's|^#/opt/jp1ajs2/bin/jajs_spmd|/opt/jp1ajs2/bin/jajs_spmd|' /etc/opt/jp1ajs2/jajs_start", "jajs_spmd", "jajs_spmd_status"],
    solve() { for (const h of ALLSV.filter((q) => q !== "nnmi01")) sh(h, ["sed -i 's|^#/opt/jp1ajs2/bin/jajs_spmd|/opt/jp1ajs2/bin/jajs_spmd|' /etc/opt/jp1ajs2/jajs_start", "jajs_spmd"]); } },
  { id: "J-2", group: "JP1/AJS3（ジョブ管理）", title: "実行エージェントを登録する", mid: "jp1mgr01", needs: ["J-1"],
    why: "ジョブネットには「どのサーバーで動かすか」を、ホスト名ではなく「実行エージェント名」で書きます。実行エージェントとホストの対応はマネージャーで管理するので、サーバーを入れ替えても定義を書き換えずに済みます。",
    goals: [["AP01", "ap01"], ["AP02", "ap02"], ["DB01", "db01"]].map(([n, h]) => ({ t: `実行エージェント ${n} → ${h} を登録し、ajsagtshow で Normal になった`, f: () => agtOk(n, h) })),
    hints: ["ajsagtadd -a 実行エージェント名 -s ホスト名。一覧は ajsagtshow。", "Disconnect のときは、エージェント側の AJS3 が起動しているか、20242/tcp が開いているかを確認します。", "@SYSTEM はマネージャー自身を表す、最初からある実行エージェントです。"],
    cmds: ["ajsagtadd -a AP01 -s ap01", "ajsagtadd -a AP02 -s ap02", "ajsagtadd -a DB01 -s db01", "ajsagtshow"],
    solve() { sh("jp1mgr01", ["ajsagtadd -a AP01 -s ap01", "ajsagtadd -a AP02 -s ap02", "ajsagtadd -a DB01 -s db01"]); } },
  { id: "J-3", group: "JP1/AJS3（ジョブ管理）", title: "運用 PC に AJS3 - View を入れてログインする", app: "aview", needs: ["J-1"],
    why: "ジョブの定義や監視は、運用 PC の JP1/AJS3 - View（Windows の画面）で行うのが一般的です。View はマネージャーの 20244/tcp に接続し、ログインには認証サーバの JP1 ユーザーを使います。",
    goals: [
      { t: "運用 PC に JP1/AJS3 - View をインストールした", f: () => !!S.pc.apps.aview },
      { t: "jp1admin で jp1mgr01 にログインした", f: () => (S.track.aviewLogin || 0) > 0 },
    ],
    hints: ["運用 PC → 「プログラムのインストール」で入れます。", "ログインできないときは、メッセージを読みます：接続できない（ポート・名前解決）／パスワード違い／権限がない（JP1_UserLevel）／マッピングがない（マネージャーの jp1BsUmap.conf）。"],
    solve() { S.pc.apps.aview = "13-50"; aviewLogin("jp1admin", PW, "jp1mgr01"); } },
  { id: "J-4", group: "JP1/AJS3（ジョブ管理）", title: "日次売上のジョブネットを定義する", app: "aview", needs: ["J-2", "J-3"],
    why: "ジョブネットは「どのジョブを、どの順番で、どのサーバーで」動かすかを表した流れ図です。前のジョブが正常に終わったら次へ進む、という依存関係を線で結びます。",
    goals: [
      { t: "ジョブグループ SALES を作った", f: () => sOK(() => unitAt("/SALES").ty === "g") },
      { t: "ルートジョブネット DAILY_SALES を作った", f: () => sOK(() => unitAt(NET).ty === "n") },
      { t: "EXTRACT（AP01 /opt/batch/extract.sh）→ AGGREGATE（AP02 /opt/batch/aggregate.sh）→ REPORT（AP01 /opt/batch/report.sh）の順につないだ", f: () => jobOk(NET, DAILY_JOBS.slice(0, 3)) },
      { t: "BACKUP（DB01 /opt/batch/backup_db.sh）を、ほかと並行して動くように（先行なしで）置いた", f: () => jobOk(NET, DAILY_JOBS.slice(3)) },
    ],
    hints: ["AJS3 - View の左のツリーで AJSROOT1 を選び、ジョブグループ → その中にジョブネットを作ります。", "ジョブの種類は「UNIX ジョブ」。スクリプトファイル名は実行先のフルパスです。", "実行エージェントを空にすると、ジョブネットの既定（@SYSTEM＝マネージャー）で動きます。", "先行ジョブを選ぶと、図に矢印が引かれます。"],
    solve() { defineNet(NET, DAILY_JOBS); } },
  { id: "J-5", group: "JP1/AJS3（ジョブ管理）", title: "即時実行して、正常終了を確かめる", app: "aview", needs: ["J-4"],
    why: "定義したら、まず即時実行で動くかを確認します。AJS3 - View のジョブネットモニターで、ジョブが色で状態を示しながら進んでいくのを見ます。",
    goals: [
      { t: "DAILY_SALES を即時実行で登録した", f: () => gensOf(NET).length > 0 },
      { t: "4 つのジョブがすべて正常終了した", f: () => sOK(() => { const g = gensOf(NET).find((x) => x.st === "正常終了"); return g && DAILY_JOBS.every((w) => g.jobs[w.name] && g.jobs[w.name].st === "正常終了"); }) },
      { t: "（任意）ジョブの実行結果詳細で、標準出力を確認した", f: () => !!S.track.jobDetail, opt: true },
    ],
    hints: ["ジョブネットを選んで「実行登録（即時実行）」。マネージャーで ajsentry -n /SALES/DAILY_SALES でも同じです。", "ジョブには数分かかります。画面上部の「+10 分」や「次の予定まで」で時計を進めます。", "起動失敗になったら、ジョブを押して詳細のメッセージを読みます（マッピング・実行権限・ポートなど）。"],
    cmds: ["ajsentry -n /SALES/DAILY_SALES", "ajsshow /SALES/DAILY_SALES"],
    solve() { ajsEntry(NET, "now", "jp1admin"); waitFor(() => gensOf(NET).some((g) => JST_DONE.includes(g.st)), 30); S.track.jobDetail = true; } },
  { id: "J-6", group: "JP1/AJS3（ジョブ管理）", title: "カレンダーとスケジュールで、平日 22:00 に自動実行する", app: "aview", needs: ["J-5"],
    why: "業務の締めは「平日の夜だけ」「年末年始は休み」などが普通です。ジョブグループのカレンダーで運用日と休業日を決め、ジョブネットのスケジュールで時刻とサイクルを決め、「計画実行」で登録すると、あとは JP1 が毎日自動で動かします。",
    goals: [
      { t: "SALES のカレンダーで、月〜金を運用日・土日を休業日にした", f: () => sOK(() => { const c = unitAt("/SALES").cal; return c && [1, 2, 3, 4, 5].every((d) => c.week[d] !== false) && c.week[0] === false && c.week[6] === false; }) },
      { t: "DAILY_SALES に、毎日 22:00・休業日は実行しない、のスケジュールを定義した", f: () => sOK(() => { const s = unitAt(NET).sched; return s.time === "22:00" && s.cyc === "day" && s.hol === "skip"; }) },
      { t: "DAILY_SALES を計画実行で登録した", f: () => sOK(() => AJS().reg[NET].mode === "plan") },
      { t: "時計を進めて、計画どおり 22:00 に始まった世代が正常終了した", f: () => sOK(() => gensOf(NET).some((g) => g.st === "正常終了" && jst(g.start).h === 22 && AJS().reg[NET])) },
    ],
    hints: ["カレンダーは SALES（ジョブグループ）を選んだ画面にあります。", "スケジュールはジョブネットの「スケジュール」タブ。「この先の実行予定」で、土日が飛ばされているかを確かめます。", "「次の予定まで」で、次にジョブが動く時刻まで時計を進められます。"],
    solve() { const u = unitAt("/SALES"); u.cal = { week: [false, true, true, true, true, true, false], off: [], on: [] }; const n = unitAt(NET); n.sched = { date: dayKey(S.clock), time: "22:00", cyc: "day", hol: "skip" }; const a = AJS(); if (a.reg[NET]) ajsLeave(NET); ajsEntry(NET, "plan", "jp1admin"); waitFor(() => gensOf(NET).some((g) => g.st === "正常終了" && jst(g.start).h === 22), 60 * 24 * 4); } },
  { id: "J-7", group: "JP1/AJS3（ジョブ管理）", title: "ジョブの異常終了を調べて、再実行する", app: "aview", needs: ["J-5"],
    why: "現場で最も多い対応が「ジョブの異常終了」です。どのジョブが、どのサーバーで、どんなメッセージで止まったかを確かめ、原因を直してから、止まったジョブから再実行します。最初から全部やり直すと、二重処理になることがあります。",
    goals: [
      { t: "AGGREGATE の異常終了を確認した（ジョブの実行結果詳細）", f: () => !!S.track.sawAgg },
      { t: "原因（ap02 の設定ファイル）を直した", f: () => !!readF(M("ap02"), "/etc/batch/aggregate.conf") },
      { t: "異常終了したジョブから再実行して、ジョブネットが正常終了した", f: () => sOK(() => { const g = gensOf(NET).find((x) => x.gid === S.track.j7gen); return g && g.rerun > 0 && g.st === "正常終了"; }) },
    ],
    brk() { const m = M("ap02"); const c = readF(m, "/etc/batch/aggregate.conf"); if (c != null) { wfile(m, "/etc/batch/aggregate.conf.old", c, { mode: "644" }); delete m.fs["/etc/batch/aggregate.conf"]; } const a = AJS(); if (a.reg[NET] && a.reg[NET].mode === "plan") { /* 計画実行中でも、臨時で即時実行の世代を作る */ const g = newGen(NET, S.clock, "jp1admin"); a.gens.push(g); ajsStep(); S.track.j7gen = g.gid; } else { if (a.reg[NET]) ajsLeave(NET); ajsEntry(NET, "now", "jp1admin"); S.track.j7gen = curGen(NET).gid; } waitFor(() => { const g = gensOf(NET).find((x) => x.gid === S.track.j7gen); return g && JST_DONE.includes(g.st); }, 30); S.track.sawAgg = false; },
    hints: ["View のジョブネットモニターで赤いジョブを押し、標準エラー出力を読みます。", "ap02 で ls /etc/batch を見ると…。昨夜の作業で名前が変わってしまったようです。", "直したら「再実行（異常終了したジョブから）」。コマンドなら ajsrerun /SALES/DAILY_SALES です。"],
    cmds: ["ls -l /etc/batch", "mv /etc/batch/aggregate.conf.old /etc/batch/aggregate.conf", "ajsrerun /SALES/DAILY_SALES"],
    solve() { S.track.sawAgg = true; const m = M("ap02"); sh("ap02", ["mv /etc/batch/aggregate.conf.old /etc/batch/aggregate.conf"]); if (!readF(m, "/etc/batch/aggregate.conf")) wfile(m, "/etc/batch/aggregate.conf", "TARGET=daily\nCURRENCY=JPY\n", { mode: "644" }); const g = gensOf(NET).find((x) => x.gid === S.track.j7gen); if (g && g.st !== "正常終了") { if (g !== lastGen(NET)) { g.rerunAny = true; } ajsRerunGen(g); } waitFor(() => { const q = gensOf(NET).find((x) => x.gid === S.track.j7gen); return q && q.st === "正常終了"; }, 30); } },
  { id: "J-8", group: "JP1/AJS3（ジョブ管理）", title: "ファイルが届いたら動くジョブと、失敗時のリカバリー", app: "aview", needs: ["J-5"],
    why: "取引先からファイルが届いた時点で処理を始めたい、という要件はよくあります。ファイル監視ジョブはファイルができるまで待ち、できたら次へ進みます。失敗したときだけ動く「リカバリージョブ」で後始末を自動化できます。",
    goals: [
      { t: "ジョブネット ORDER_IMPORT に WAIT_ORDER（ファイル監視・AP01・/data/in/order.csv）→ IMPORT（AP01 /opt/batch/import.sh）を定義した", f: () => jobOk(ORD, ORD_JOBS.slice(0, 2)) },
      { t: "IMPORT のあとに、リカバリー UNIX ジョブ RECOVER（AP01 /opt/batch/notify_fail.sh）を置いた", f: () => jobOk(ORD, ORD_JOBS.slice(2)) },
      { t: "即時実行し、ap01 に /data/in/order.csv を置いてジョブネットが正常終了した（RECOVER は未実行終了）", f: () => sOK(() => gensOf(ORD).some((g) => g.st === "正常終了" && g.jobs.WAIT_ORDER.st === "正常終了" && g.jobs.RECOVER.st === "未実行終了")) },
    ],
    hints: ["WAIT_ORDER の種類を「ファイル監視ジョブ」にします。実行すると「実行中」のまま待ち続けます。", "ap01 で echo \"id,qty\" > /data/in/order.csv のようにファイルを作ってから時計を進めます。", "IMPORT を失敗させる（ファイルを空にしない限り）と RECOVER が動きます。試してみてもかまいません。"],
    cmds: ['echo "100231,3" > /data/in/order.csv'],
    solve() { defineNet(ORD, ORD_JOBS); if (AJS().reg[ORD]) { try { ajsLeave(ORD); } catch (e) { /* 実行中なら待つ */ } } ajsEntry(ORD, "now", "jp1admin"); tick(60); sh("ap01", ['echo "100231,3" > /data/in/order.csv']); waitFor(() => gensOf(ORD).some((g) => JST_DONE.includes(g.st)), 20); } },
  // ---------- JP1/IM ----------
  { id: "I-1", group: "JP1/IM3（統合管理）", title: "IM - Manager をセットアップして起動する", mid: "jp1mgr01", needs: ["S-3"],
    why: "JP1/IM3 - Manager は、各サーバーで起きた出来事（JP1 イベント）を 1 か所に集めて見せる司令塔です。V13 では統合監視 DB・IM 構成管理・インテリジェント統合管理基盤（統合オペレーション・ビューアー）をセットアップしてから起動します。",
    goals: [
      { t: "統合監視 DB をセットアップして有効にした（jcodbsetup → jcoimdef -db ON）", f: () => sOK(() => IM().db && IM().dbOn) },
      { t: "IM 構成管理 DB をセットアップして有効にした（jcfdbsetup → jcoimdef -cf ON）", f: () => sOK(() => IM().cfdb && IM().cf) },
      { t: "インテリジェント統合管理データベースをセットアップした（jimgndbsetup）", f: () => sOK(() => IM().gndb) },
      { t: "JP1/IM - Manager を起動した（jco_start）", f: () => sOK(() => IM().run) },
    ],
    hints: ["セットアップ情報ファイルは /etc/opt/jp1imm/conf/imdb/setup/jimdbsetupinfo.conf にあります。", "jcfdbsetup と jimgndbsetup は IM - Manager が停止しているときに実行します。", "起動は /etc/opt/jp1cons/jco_start、状態は jco_spmd_status、停止は jco_spmd_stop。"],
    cmds: ["/opt/jp1imm/bin/imdb/jcodbsetup -f /etc/opt/jp1imm/conf/imdb/setup/jimdbsetupinfo.conf -q", "jcoimdef -db ON", "/opt/jp1imm/bin/imdb/jcfdbsetup -s -q", "jcoimdef -cf ON", "jimgndbsetup", "/etc/opt/jp1cons/jco_start", "jcoimdef"],
    solve() { sh("jp1mgr01", ["jcodbsetup -f /etc/opt/jp1imm/conf/imdb/setup/jimdbsetupinfo.conf -q", "jcoimdef -db ON", "jcfdbsetup -s -q", "jcoimdef -cf ON", "jimgndbsetup", "jco_start"]); } },
  { id: "I-2", group: "JP1/IM3（統合管理）", title: "IM 構成管理でエージェントをぶら下げ、イベントを集める", app: "iview", needs: ["I-1", "S-2"],
    why: "どのサーバーのイベントを、どのマネージャーに集めるか（システムの階層）を IM 構成管理で決めて「反映」すると、各エージェントの JP1/Base に転送設定が自動で入ります。1 台ずつ転送設定ファイルを書く手間がなくなります。",
    goals: [
      { t: "運用 PC に JP1/IM - View を入れ、jp1admin でログインした", f: () => !!S.pc.apps.iview && (S.track.iviewLogin || 0) > 0 },
      { t: "IM 構成管理で ap01・ap02・db01・nnmi01 をエージェントとして登録し、反映に成功した", f: () => sOK(() => [...AGTS, "nnmi01"].every((h) => IM().applied.res.some((r) => r.h === h && r.ok))) },
      { t: "ap01 で jevsend したエラーのイベントが、マネージャーのイベントコンソールに届いた", f: () => evOnMgr((e) => e.fwdFrom === "ap01" && e.prod === "jevsend" && SEVS.indexOf(e.sev) <= 3) },
    ],
    hints: ["IM - View の「IM 構成管理」タブで、ホストを追加して「システム構成を反映」を押します。", "反映に失敗したら、エージェントの JP1/Base が起動しているか、20306・20600 が開いているかを見ます。", "テストは ap01 で jevsend -i 100 -m \"転送テスト\" -e SEVERITY=Error。重要イベント（警告以上）だけが転送されます。"],
    cmds: ['jevsend -i 100 -m "転送テスト" -e SEVERITY=Error'], cmdsNote: "ap01 のターミナルで実行します",
    solve() { S.pc.apps.iview = "13-00"; iviewLogin("jp1admin", PW, "jp1mgr01"); const i = IM(); for (const h of [...AGTS, "nnmi01"]) if (!i.hier.includes(h)) i.hier.push(h); imApply(); sh("ap01", ['jevsend -i 100 -m "転送テスト" -e SEVERITY=Error']); } },
  { id: "I-3", group: "JP1/IM3（統合管理）", title: "アプリのログに出たエラーを JP1 イベントにする", mid: "ap01", needs: ["I-2"],
    why: "JP1 に対応していない業務アプリでも、ログファイルに出たエラーを JP1/Base の「ログファイルトラップ」で拾えば、JP1 イベントとして監視できます。決まった文字（ERROR など）を見張り、見つけたらイベントにします。",
    goals: [
      { t: "ap01 で /var/log/shop/app.log を監視するログファイルトラップを起動した", f: () => sOK(() => J(M("ap01")).base.traps.some((t) => t.run && t.file === "/var/log/shop/app.log")) },
      { t: "ログに ERROR の行が出て、マネージャーに ID 00000111 のイベントが届いた", f: () => evOnMgr((e) => e.fwdFrom === "ap01" && e.id === "00000111") },
      { t: "イベントコンソールで、そのイベントの対処状況を「処理済み」にした", f: () => evOnMgr((e) => e.fwdFrom === "ap01" && e.id === "00000111" && e.st === "処理済み") },
    ],
    hints: ["動作定義ファイルのサンプルは /etc/opt/jp1base/conf/logtrap/sample.conf.model。cp で shop.conf を作って使います。", "jevlogstart -f 動作定義ファイル 監視するログ で起動、jevlogstat で確認します。", "試すには echo \"... ERROR payment timeout\" >> /var/log/shop/app.log。", "本物では、再起動しても自動で監視を始めるよう、起動時の定義にも登録しておきます。"],
    cmds: ["cp /etc/opt/jp1base/conf/logtrap/sample.conf.model /etc/opt/jp1base/conf/logtrap/shop.conf", "jevlogstart -f /etc/opt/jp1base/conf/logtrap/shop.conf /var/log/shop/app.log", "jevlogstat", 'echo "2026-11-30 10:12:03 ERROR payment timeout id=100245" >> /var/log/shop/app.log'],
    solve() { sh("ap01", ["cp /etc/opt/jp1base/conf/logtrap/sample.conf.model /etc/opt/jp1base/conf/logtrap/shop.conf", "jevlogstart -f /etc/opt/jp1base/conf/logtrap/shop.conf /var/log/shop/app.log", 'echo "2026-11-30 10:12:03 ERROR payment timeout id=100245" >> /var/log/shop/app.log']); scanTraps(); const e = J(MGR()).base.evdb.slice().reverse().find((q) => q.fwdFrom === "ap01" && q.id === "00000111"); if (e) e.st = "処理済み"; } },
  { id: "I-4", group: "JP1/IM3（統合管理）", title: "統合オペレーション・ビューアーで全体を見る", page: "iov", needs: ["I-2"],
    why: "V13 の統合オペレーション・ビューアーはブラウザで使う画面で、サーバーやジョブネットを「つながり」としてツリーで見せ、どこに問題があるかを色で示します。IM 構成管理の情報からツリーを作ります。",
    goals: [
      { t: "マネージャーで jddcreatetree → jddupdatetree を実行してツリーを作った", f: () => sOK(() => IM().tree) },
      { t: "運用 PC のブラウザで http://jp1mgr01:20703/login を開き、jp1admin でログインした", f: () => !!S.track.iovLogin },
    ],
    hints: ["ツリーは IM 構成管理の「反映」が終わってから作ります。", "ブラウザで開けないときは、jp1mgr01 の 20703/tcp と、IM - Manager が起動しているかを確認します。"],
    cmds: ["jddcreatetree", "jddupdatetree"],
    solve() { sh("jp1mgr01", ["jddcreatetree", "jddupdatetree"]); S.track.iovLogin = true; S.pc.browser.sess.iov = "jp1admin"; } },
  { id: "I-5", group: "JP1/IM3（統合管理）", title: "ジョブが異常終了したら、自動でメールを送る", app: "iview", needs: ["I-2", "J-5"],
    why: "夜間に人が画面を見ていなくても気づけるよう、決まったイベントが来たら自動でコマンドを実行する「自動アクション」を設定します。ここでは JP1/IM の jimmail でメールを送ります。",
    goals: [
      { t: "jimmail.conf に SMTP サーバー mail.lab.local を設定した", f: () => mailConf(M("jp1mgr01")).srv === "mail.lab.local" },
      { t: "イベント ID 00004107（ジョブの異常終了）で jimmail を実行する自動アクションを作った", f: () => sOK(() => IM().actions.some((a) => a.on && parseInt(a.cond.id, 16) === 0x4107 && /jimmail/.test(a.cmd))) },
      { t: "ジョブが異常終了し、ops@lab.local の受信箱に通知メールが届いた", f: () => S.mail.some((m) => m.from === "jp1-alert@lab.local" && /4107|異常/.test(m.subj + m.body)) },
    ],
    hints: ["設定ファイルは /etc/opt/jp1imm/conf/jimmail/jimmail.conf。SMTPServer= の右に書きます。", "まずマネージャーで jimmail -to ops@lab.local -s テスト -b テスト を実行し、受信箱に届くかを確かめます。", "コマンドの中で $EVMSG（メッセージ）や $EVHOST（ホスト）が使えます。", "異常終了を起こすには、ap02 で mv /etc/batch/aggregate.conf /tmp/ してから DAILY_SALES を即時実行します（あとで戻します）。"],
    cmds: ["sed -i 's/^SMTPServer=$/SMTPServer=mail.lab.local/' /etc/opt/jp1imm/conf/jimmail/jimmail.conf", "jimmail -to ops@lab.local -s テスト -b テスト", 'jimmail -to ops@lab.local -s "JP1 障害通知 $EVHOST" -b "$EVMSG"'], cmdsNote: "最後の行は、自動アクションのコマンド欄に入れる内容です",
    solve() { sh("jp1mgr01", ["sed -i 's/^SMTPServer=$/SMTPServer=mail.lab.local/' /etc/opt/jp1imm/conf/jimmail/jimmail.conf"]); const i = IM(); if (!i.actions.some((a) => parseInt(a.cond.id, 16) === 0x4107)) i.actions.push({ on: true, name: "ジョブ異常をメール", cond: { id: "00004107", sev: [], host: "", msg: "" }, target: "jp1mgr01", user: "jp1admin", cmd: 'jimmail -to ops@lab.local -s "JP1 障害通知 4107 $EVHOST" -b "$EVMSG"' }); evAjs("00004107", "Error", "KAVS0265-E", "ジョブが異常終了しました。(ジョブ名: AJSROOT1:/SALES/DAILY_SALES/AGGREGATE : 演習) 戻り値=1"); } },
  // ---------- JP1/PFM ----------
  { id: "P-1", group: "JP1/PFM（性能管理）", title: "PFM - Manager と Web Console を起動する", mid: "jp1mgr01", needs: ["B-4"],
    why: "JP1/PFM は CPU・メモリー・ディスクなどの性能データを集めて、しきい値を超えたら知らせる製品です。データはエージェントが集めて、マネージャーが一元管理し、Web Console（ブラウザの画面）で見ます。",
    goals: [
      { t: "PFM - Manager のサービスを起動した（jpcspm start -key all）", f: () => sOK(() => PFM().run) },
      { t: "PFM - Web Console を起動した（jpcwstart）", f: () => sOK(() => PFM().wc.run) },
      { t: "運用 PC のブラウザで Web Console にログインした", f: () => !!S.track.pfmLogin },
    ],
    hints: ["Web Console は http://jp1mgr01:20358/PFMWebConsole/login.do です。", "PFM は初期状態で、ユーザー ADMINISTRATOR（パスワードなし）でログインできます。本番では必ずパスワードを設定します。", "jpctool service list で、PFM のサービスの状態を一覧できます。"],
    cmds: ["jpcspm start -key all", "jpcwstart", "jpctool service list"],
    solve() { sh("jp1mgr01", ["jpcspm start -key all", "jpcwstart"]); S.track.pfmLogin = true; S.pc.browser.sess.pfm = "ADMINISTRATOR"; } },
  { id: "P-2", group: "JP1/PFM（性能管理）", title: "業務サーバーの PFM エージェントをマネージャーにつなぐ", mid: "ap01", needs: ["P-1", "B-2"],
    why: "エージェントは「どの PFM - Manager にデータを送るか」を jpcconf mgrhost で設定してから起動します。設定せずに起動したり、マネージャーにつながらなかったりすると、スタンドアロン（単独）で動き、監視画面に出てきません。",
    goals: AGTS.map((h) => ({ t: `${h}：接続先を jp1mgr01 にして起動し、Web Console のエージェント一覧に出た`, f: () => sOK(() => PFM().agents[svcIdOf(h)].conn && J(M(h)).pfmagt.run) })),
    hints: ["jpcconf mgrhost define -host jp1mgr01 は、PFM のサービスを止めた状態で実行します。", "起動は jpcspm start -key all。jpcconf mgrhost display で接続先を確認できます。"],
    cmds: ["jpcconf mgrhost define -host jp1mgr01", "jpcspm start -key all", "jpcconf mgrhost display"],
    solve() { for (const h of AGTS) sh(h, ["jpcspm stop -key all", "jpcconf mgrhost define -host jp1mgr01", "jpcspm start -key all"]); } },
  { id: "P-3", group: "JP1/PFM（性能管理）", title: "アラームテーブルを作って、エージェントに割り当てる", page: "pfm", needs: ["P-2"],
    why: "「CPU 使用率が 80% で警告、90% で異常」のような監視条件をアラーム、その集まりをアラームテーブルと呼びます。テンプレートをコピーして自社用に直し、監視したいエージェントに割り当て（バインド）ます。JP1 イベントを出す設定にすると、JP1/IM でまとめて見られます。",
    goals: [
      { t: "テンプレートのアラームテーブルをコピーして、自分用のテーブルを作った", f: () => sOK(() => Object.values(PFM().tables).some((t) => !t.tmpl)) },
      { t: "そのテーブルで「JP1 イベントを発行する」を有効にした", f: () => !!pfmTable() },
      { t: "ap01・ap02・db01 のエージェントにバインドした", f: () => sOK(() => { const t = pfmTable(); return t && AGTS.every((h) => PFM().bind[svcIdOf(h)] === t[0]); }) },
    ],
    hints: ["Web Console の「アラーム」でテンプレートを選び「コピー」。テンプレートそのものは編集できません。", "しきい値はそのままでも、値を変えてもかまいません（異常 90% 以下にしておくと、次のミッションで検知しやすくなります）。"],
    solve() { const p = PFM(); if (!p.tables.LAB_UNIX) pfmCopyTable(PFM_TMPL, "LAB_UNIX"); p.tables.LAB_UNIX.jp1 = true; for (const h of AGTS) p.bind[svcIdOf(h)] = "LAB_UNIX"; } },
  { id: "P-4", group: "JP1/PFM（性能管理）", title: "CPU の高負荷を検知して、JP1/IM で受け取る", mid: "db01", needs: ["P-3", "I-2"],
    why: "実際に負荷をかけて、PFM がしきい値超えを検知し、JP1 イベントとしてマネージャーに届くまでを確かめます。性能（PFM）・イベント（Base）・監視画面（IM）の連携がつながっているかの確認です。",
    goals: [
      { t: "db01 に stress-ng を入れて CPU に負荷をかけた", f: () => M("db01").pkgs.includes("stress-ng") && !!(S.track.stressOn || {}).db01 },
      { t: "Web Console で db01 の CPU Usage が異常（EXCEPTION）になった", f: () => sOK(() => PFM().events.some((e) => e.host === "db01" && e.alarm === "CPU Usage" && e.st === "EXCEPTION")) },
      { t: "マネージャーのイベントコンソールに、db01 の PFM アラーム（ID 00004840・エラー）が届いた", f: () => evOnMgr((e) => e.fwdFrom === "db01" && e.id === "00004840" && e.sev === "Error") },
    ],
    hints: ["dnf install -y stress-ng のあと stress-ng --cpu 2 --timeout 10m。", "性能データは 1 分ごとに集めます。「+10 分」で時計を進めます。", "届かないときは、テーブルの「JP1 イベントを発行する」と、db01 の JP1/Base の転送設定（I-2 の反映）を確認します。"],
    cmds: ["dnf install -y stress-ng", "stress-ng --cpu 2 --timeout 10m"],
    solve() { sh("db01", ["dnf install -y stress-ng", "stress-ng --cpu 2 --timeout 10m"]); waitFor(() => evOnMgr((e) => e.fwdFrom === "db01" && e.id === "00004840" && e.sev === "Error"), 12); } },
  // ---------- JP1/NNMi ----------
  { id: "N-1", group: "JP1/NNMi（ネットワーク監視）", title: "NNMi を起動して、ネットワーク機器を検出する", page: "nnmi", needs: ["B-4", "B-3"],
    why: "NNMi は SNMP で機器に問い合わせ、スイッチやファイアウォールを見つけて（検出）、インターフェイスの状態を定期的に確認します。機器側で設定した SNMP のコミュニティ名を NNMi に教え、検出の起点（シード）を登録します。",
    goals: [
      { t: "nnmi01 で NNMi を起動した（ovstart）", f: () => sOK(() => NNM().run) },
      { t: "ブラウザで NNMi（http://nnmi01/nnm/）に system でログインした", f: () => !!S.track.nnmLogin },
      { t: `コミュニティ名 ${SNMP_COMM} を設定し、core-sw01 をシードにして 4 台の機器を検出した`, f: () => sOK(() => NWDEV.every((d) => NNM().nodes[d.id] && NNM().nodes[d.id].snmp)) },
    ],
    hints: ["機器の SNMP コミュニティ名は、ネットワーク担当から jp1-ro と聞いています（読み取り専用）。", "「検出のシード」に core-sw01 を入れ、自動検出を有効にすると、つながっている機器も見つけます。", "NNMi 本体は 80/tcp で画面を出します。開けないときは nnmi01 のファイアウォールを見ます。"],
    cmds: ["ovstart", "ovstatus -c"],
    solve() { sh("nnmi01", ["ovstart"]); const n = NNM(); S.track.nnmLogin = true; S.pc.browser.sess.nnm = "system"; if (!n.comm.includes(SNMP_COMM)) n.comm.push(SNMP_COMM); if (!n.seeds.includes("core-sw01")) n.seeds.push("core-sw01"); n.auto = true; nnmDiscover(); } },
  { id: "N-2", group: "JP1/NNMi（ネットワーク監視）", title: "スイッチのポート障害を、JP1/IM で受け取る", page: "nnmi", needs: ["N-1", "I-2"],
    why: "NNMi が見つけたインシデントを、EG for NNMi が JP1 イベントに変換し、JP1/Base の転送で IM - Manager に届けます。サーバーの障害もネットワークの障害も、同じイベントコンソールで見られるようになります。",
    goals: [
      { t: "NNMi の画面で、JP1 イベントへの変換（EG for NNMi）を有効にした", f: () => sOK(() => J(M("nnmi01")).imeg.conv) },
      { t: "acc-sw01 のインターフェイス障害が、NNMi のインシデントになった", f: () => sOK(() => NNM().inc.some((i) => i.node === "acc-sw01" && i.name === "InterfaceDown")) },
      { t: "そのインシデントが JP1 イベントとして、マネージャーのイベントコンソールに届いた", f: () => evOnMgr((e) => e.fwdFrom === "nnmi01" && e.attr && e.attr.nnmInc === "InterfaceDown") },
      { t: "（任意）構成図でポートを復旧させ、InterfaceUp を確認した", f: () => sOK(() => NNM().inc.some((i) => i.node === "acc-sw01" && i.name === "InterfaceUp")), opt: true },
    ],
    brk() { S.net.down["acc-sw01:Gi1/0/3"] = true; },
    hints: ["「障害を発生させる」で、acc-sw01 の Gi1/0/3 のケーブルが抜けた状態になります。", "NNMi は 5 分ごとに機器を確認します。「+10 分」で時計を進めます。", "EG の設定で変換するのは重大度 Critical・Major が既定です。インターフェイス障害（Minor）も変換の対象に入れます。"],
    solve() { const eg = J(M("nnmi01")).imeg; eg.conv = true; if (!eg.sev.includes("Minor")) eg.sev.push("Minor"); if (!S.net.down["acc-sw01:Gi1/0/3"]) S.net.down["acc-sw01:Gi1/0/3"] = true; const n = NNM(); const nd = n.nodes["acc-sw01"]; if (nd) nd.ifs["Gi1/0/3"] = "Up"; n.lastPoll = 0; nnmStep(); } },
  // ---------- 障害対応 ----------
  { id: "T-1", group: "障害対応", title: "ap02 のジョブだけが起動失敗する", app: "aview", needs: ["J-5"],
    why: "同じジョブネットの中で、特定のサーバーのジョブだけが「起動失敗」になる——設定変更のあとによく起きる障害です。実行結果詳細のメッセージから、どこの何が足りないかを読み取ります。",
    story: "昨日、ap02 の JP1 の設定を整理した担当者がいたようです。今朝、日次のジョブが止まりました。",
    goals: [
      { t: "原因を直した（ap02 で jp1admin のマッピングが使える）", f: () => sOK(() => mapUser(M("ap02"), "jp1admin", "jp1mgr01").ok) },
      { t: "DAILY_SALES を再実行（または即時実行）して正常終了した", f: () => sOK(() => gensOf(NET).some((g) => g.st === "正常終了" && (g.end || 0) > (S.track.t1at || 0))) },
    ],
    brk() { const m = M("ap02"); J(m).base.umap = []; wfile(m, UMAP, readF(m, UMAP).split("\n").filter((l) => !/^jp1admin:/.test(l)).join("\n")); const a = AJS(); const g = newGen(NET, S.clock, "jp1admin"); a.gens.push(g); ajsStep(); waitFor(() => JST_DONE.includes(g.st), 20); S.track.t1at = S.clock; },
    hints: ["View で起動失敗のジョブ（AGGREGATE）を押し、メッセージを読みます。", "ap02 で jbsgetumap を実行すると…。", "直したら「再実行（異常終了したジョブから）」。"],
    cmds: ["jbsgetumap", `echo "jp1admin:jp1mgr01:batch" >> ${UMAP}`, "jbsmkumap"],
    solve() { sh("ap02", [`echo "jp1admin:jp1mgr01:batch" >> ${UMAP}`, "jbsmkumap"]); const g = lastGen(NET); try { ajsRerunGen(g); } catch (e) { const a = AJS(); a.gens.push(newGen(NET, S.clock, "jp1admin")); ajsStep(); } waitFor(() => gensOf(NET).some((q) => q.st === "正常終了" && (q.end || 0) > S.track.t1at), 20); } },
  { id: "T-2", group: "障害対応", title: "ap01 のイベントがマネージャーに届かない", mid: "ap01", needs: ["I-2"],
    why: "監視画面に何も出ていないのは「平和」なのか「届いていない」のか。イベントが届かないときは、送信元の転送設定・転送待ちの数・通信経路を順に確かめます。",
    story: "ネットワーク担当が jp1mgr01 のファイアウォールを整理したあと、ap01 のテストイベントが届かなくなったと連絡がありました。",
    goals: [
      { t: "原因を直した（jp1mgr01 で 20098/tcp が許可されている）", f: () => fwOk("jp1mgr01", [20098]) && fwPermOk("jp1mgr01", [20098]) },
      { t: "ap01 にたまっていたイベントが送られ、テストイベント（T2-CHECK）がマネージャーに届いた", f: () => evOnMgr((e) => e.fwdFrom === "ap01" && /T2-CHECK/.test(e.msg)) },
    ],
    brk() { const m = M("jp1mgr01"); for (const z of [m.fw.perm, m.fw.run]) { z.ports = z.ports.filter((p) => !/^20098/.test(p)); if (!z.ports.includes("20099/tcp")) z.ports.push("20099/tcp"); } sh("ap01", ['jevsend -i 200 -m "T2-CHECK 転送テスト" -e SEVERITY=Warning']); },
    hints: ["ap01 で jevstat を見ると「転送待ち」の件数がわかります。", "ap01 から nc -zv jp1mgr01 20098（nmap-ncat が必要）や jp1ping で通信を確かめます。", "jp1mgr01 で firewall-cmd --list-ports を見比べます。直せば、たまっていたイベントは自動で送られます。"],
    cmds: ["jevstat", "firewall-cmd --list-ports", "firewall-cmd --permanent --add-port=20098/tcp", "firewall-cmd --reload"],
    solve() { sh("jp1mgr01", ["firewall-cmd --permanent --add-port=20098/tcp", "firewall-cmd --reload"]); tick(60); retryForward(M("ap01")); } },
  { id: "T-3", group: "障害対応", title: "ap02 の性能データが Web Console に出てこない", mid: "ap02", needs: ["P-2"],
    why: "PFM のエージェントが動いているのに、マネージャーで見えない——接続先の設定違いでスタンドアロンになっている典型例です。",
    story: "ap02 の PFM を入れ直した、と作業記録にあります。",
    goals: [
      { t: "ap02 の接続先を正しいマネージャー（jp1mgr01）に直した", f: () => sOK(() => J(M("ap02")).pfmagt.mgrhost === "jp1mgr01") },
      { t: "ap02 のエージェントがマネージャーに接続した", f: () => sOK(() => PFM().agents[svcIdOf("ap02")].conn && J(M("ap02")).pfmagt.run) },
    ],
    brk() { const g = J(M("ap02")).pfmagt; g.run = false; g.mgrhost = "jp1mgr1"; pfmAgentStart(M("ap02")); const p = PFM(); if (p.agents[svcIdOf("ap02")]) p.agents[svcIdOf("ap02")].conn = false; },
    hints: ["ap02 で jpcconf mgrhost display を見ます。", "接続先を変えるには、jpcspm stop -key all → jpcconf mgrhost define -host … → jpcspm start -key all。"],
    cmds: ["jpcconf mgrhost display", "jpcspm stop -key all", "jpcconf mgrhost define -host jp1mgr01", "jpcspm start -key all"],
    solve() { sh("ap02", ["jpcspm stop -key all", "jpcconf mgrhost define -host jp1mgr01", "jpcspm start -key all"]); } },
  // ---------- 運用 ----------
  { id: "F-1", group: "運用（バックアップと保守）", title: "JP1 の定義をバックアップする", mid: "jp1mgr01", needs: ["J-4", "S-3"],
    why: "ジョブネットの定義や JP1/Base の設定は、作り直すと大変な資産です。変更の前後や定期的に、テキストで書き出して保管します。ajsprint の出力は ajsdefine でそのまま戻せます。",
    goals: [
      { t: "ajsprint で /SALES 以下の定義を /root/backup/ajs_SALES.txt に書き出した", f: () => /unit=\/SALES/.test(readF(M("jp1mgr01"), "/root/backup/ajs_SALES.txt") || "") },
      { t: "jbsgetcnf で JP1 の共通定義を /root/backup/jbsgetcnf.txt に書き出した", f: () => /JP1BASE/.test(readF(M("jp1mgr01"), "/root/backup/jbsgetcnf.txt") || "") },
      { t: "JP1_UserLevel と jp1BsUmap.conf を /root/backup にコピーした", f: () => !!readF(M("jp1mgr01"), "/root/backup/JP1_UserLevel") && !!readF(M("jp1mgr01"), "/root/backup/jp1BsUmap.conf") },
    ],
    hints: ["mkdir -p /root/backup でフォルダーを作ります。", "ajsprint /SALES > /root/backup/ajs_SALES.txt のようにリダイレクトで保存します。"],
    cmds: ["mkdir -p /root/backup", "ajsprint /SALES > /root/backup/ajs_SALES.txt", "jbsgetcnf > /root/backup/jbsgetcnf.txt", `cp ${ULEVEL} ${UMAP} /root/backup/`],
    solve() { sh("jp1mgr01", ["mkdir -p /root/backup", "ajsprint /SALES > /root/backup/ajs_SALES.txt", "jbsgetcnf > /root/backup/jbsgetcnf.txt", `cp ${ULEVEL} /root/backup/JP1_UserLevel`, `cp ${UMAP} /root/backup/jp1BsUmap.conf`]); } },
  { id: "F-2", group: "運用（バックアップと保守）", title: "正しい順番で止めて、再起動後に自動で上がるのを確かめる", mid: "jp1mgr01", needs: ["J-1", "I-1", "P-1"],
    why: "OS のパッチ適用などでマネージャーを再起動するときは、上位の製品（IM・AJS3・PFM）から止めて、最後に JP1/Base を止めます。再起動のあと、すべてが自動で起動しているかを必ず確認します。",
    goals: [
      { t: "IM - Manager と AJS3 を止めてから、JP1/Base を停止した", f: () => !!S.track.cleanStop },
      { t: "jp1mgr01 を再起動した（reboot）", f: () => sOK(() => M("jp1mgr01").boot > S.track.cleanStop.boot) },
      { t: "再起動後、JP1/Base・AJS3・IM - Manager・PFM - Manager・Web Console がすべて自動で起動していた", f: () => sOK(() => { const j = J(M("jp1mgr01")); return M("jp1mgr01").boot > S.track.cleanStop.boot && j.base.run && j.ajs.run && j.im.run && j.pfm.run && j.pfm.wc.run; }) },
    ],
    hints: ["停止の順番：jco_spmd_stop → jajs_spmd_stop → jpcwstop → jpcspm stop -key all → jbs_spmd_stop。", "順番を間違えると、JP1/Base の停止が断られます（メッセージを読んでみます）。", "再起動後は jbs_spmd_status・jajs_spmd_status・jco_spmd_status・jpctool service list で確認します。"],
    cmds: ["jco_spmd_stop", "jajs_spmd_stop", "jpcwstop", "jpcspm stop -key all", "jbs_spmd_stop", "reboot"],
    solve() { sh("jp1mgr01", ["jco_spmd_stop", "jajs_spmd_stop", "jpcwstop", "jpcspm stop -key all", "jbs_spmd_stop"]); bootUp(M("jp1mgr01")); } },
];
const MI = Object.fromEntries(MISSIONS.map((x) => [x.id, x]));
const GROUPS = [...new Set(MISSIONS.map((m) => m.group))];
function goalsState(ms) { return ms.goals.map((g) => { let v = false; try { v = !!g.f(); } catch (e) { v = false; } return { ...g, ok: v }; }); }
function missionDone(id) { const ms = MI[id]; if (ms.brk && !S.track["brk_" + id]) return false; return goalsState(ms).every((g) => g.ok || g.opt); }
function prepare(id, seen = new Set()) {
  for (const n of MI[id].needs || []) {
    if (seen.has(n)) continue; seen.add(n);
    if (!missionDone(n)) { prepare(n, seen); const ms = MI[n]; if (ms.brk && !S.track["brk_" + n]) { doOp(() => ms.brk()); S.track["brk_" + n] = true; } const r = doOp(() => ms.solve()); if (!r.ok) console.warn("solve", n, r.e); }
    if (missionDone(n)) S.done[n] = true;
  }
}
// 世代を指定して再実行（自動解答用）
function ajsRerunGen(g) { if (!g) throw new Error("世代がありません"); const keep = AJS().gens; const others = keep.filter((x) => x.path === g.path && x !== g && JST_DONE.includes(x.st)); others.forEach((x) => (x._st = x.st, x.st = "_hide")); try { ajsRerun(g.path); } finally { others.forEach((x) => (x.st = x._st, delete x._st)); } }
