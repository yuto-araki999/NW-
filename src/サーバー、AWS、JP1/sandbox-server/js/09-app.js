// ===== 画面全体（ミッション・ターミナル・エディタ・保存） =====
const KEY = "srv-sandbox-v1";
const $ = (s) => document.querySelector(s);
const RT = {}; // ターミナルの実行時状態（保存しない）：{pend, sql, hi, ed}
let TERMSEEN = {};
let saveT = null;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { S.seen = TERMSEEN; localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 保存できない環境でも動く */ } }, 250); }
function load() {
  let st = null;
  try { const raw = localStorage.getItem(KEY); if (raw) st = JSON.parse(raw); } catch (e) { st = null; }
  const f = freshState();
  if (!st || st.v !== f.v) return f;
  for (const k of Object.keys(f)) if (!(k in st)) st[k] = f[k];
  st.ui = { ...f.ui, ...(st.ui || {}) };
  return st;
}
function toast(t) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => (el.hidden = true), 3200); }
function tline(mid, t, c = "out") { const b = (S.term[mid] = S.term[mid] || []); for (const l of String(t).replace(/\n$/, "").split("\n")) b.push({ t: l, c }); if (b.length > 500) b.splice(0, b.length - 500); }

// ---- 達成チェック ----
function checkDone() {
  const newly = [];
  for (const ms of MISSIONS) if (!S.done[ms.id] && missionDone(ms.id)) { S.done[ms.id] = true; newly.push(ms.id); }
  if (newly.length === 1) toast(`${newly[0]} 達成！ ${MI[newly[0]].title}`);
  else if (newly.length > 1) toast(`${newly.length} 個のミッションが達成済みになりました`);
}

// ---- 描画 ----
function renderAll() { checkDone(); renderTop(); renderList(); renderMission(); renderWs(); save(); }
function renderTop() {
  const n = MISSIONS.filter((m) => S.done[m.id]).length;
  $("#prog").innerHTML = `<span class="pbar"><i style="width:${Math.round((n / MISSIONS.length) * 100)}%"></i></span><span>${n} / ${MISSIONS.length}</span>`;
}
function renderList() {
  $("#mlist").innerHTML = GROUPS.map((g) => `<div class="mgrp"><h3>${g}</h3><div class="mps">${MISSIONS.filter((m) => m.group === g).map((m) => `<button type="button" class="mp${S.cur === m.id ? " cur" : ""}${S.done[m.id] ? " done" : ""}" data-act="pick" data-arg="${m.id}" aria-current="${S.cur === m.id}" title="${esc(m.title)}" aria-label="${m.id} ${esc(m.title)}${S.done[m.id] ? "（達成）" : ""}">${m.id.split("-")[1]}${S.done[m.id] ? "<i>✓</i>" : ""}</button>`).join("")}</div></div>`).join("");
}
function renderMission() {
  const ms = MI[S.cur]; const gs = goalsState(ms);
  const broken = ms.brk && S.track["brk_" + ms.id];
  const unmet = broken ? [] : (ms.needs || []).filter((n) => !missionDone(n));
  const where = ms.ws ? `${ms.ws === "phys" ? "物理ラボ" : "仮想ラボ"}を開く` : `ターミナル（${ms.mid === "db" ? "db01" : "tky-web01"}）を開く`;
  const chips = (ms.cmds || []).map((c) => `<button type="button" class="chip" data-act="chip" data-arg="${esc(c)}">${esc(c)}</button>`).join("");
  const ix = MISSIONS.indexOf(ms), prev = MISSIONS[ix - 1], next = MISSIONS[ix + 1];
  $("#mdetail").innerHTML = `<div class="mh"><span class="mid big">${ms.id}</span><span class="mg">${ms.group}</span><span class="sp"></span>${prev ? `<button type="button" class="btn sm ghost" data-act="pick" data-arg="${prev.id}" aria-label="前のミッション ${prev.id}">← ${prev.id}</button>` : ""}${next ? `<button type="button" class="btn sm ghost" data-act="pick" data-arg="${next.id}" aria-label="次のミッション ${next.id}">${next.id} →</button>` : ""}</div><h2>${ms.title}</h2>
  <p class="why">${ms.why}</p>${ms.story ? `<p class="story">${ms.story}</p>` : ""}
  ${unmet.length ? `<p class="note warn">先に ${unmet.join("・")} が必要です。自分で進めるか、下のボタンで自動的に整えます。</p>` : ""}
  <ol class="goals">${gs.map((g) => `<li class="${g.ok ? "ok" : ""}${g.opt ? " opt" : ""}"><span class="ck" aria-hidden="true">${g.ok ? "✓" : ""}</span><span>${g.t}</span><span class="sr">${g.ok ? "（達成）" : "（未達成）"}</span></li>`).join("")}</ol>
  <div class="acts">${ms.brk ? `<button type="button" class="btn pri" data-act="brk">${broken ? "もう一度障害を起こす" : "障害を発生させる"}</button>` : ""}<button type="button" class="btn${ms.brk ? "" : " pri"}" data-act="open-ws">${where}</button>${unmet.length ? `<button type="button" class="btn" data-act="prep">前提を自動で整える</button>` : ""}${ms.client ? `<button type="button" class="btn" data-act="client">クライアント PC から確認</button>` : ""}</div>
  <details class="hints"><summary>ヒント（${ms.hints.length}）</summary><ul>${ms.hints.map((h) => `<li>${h}</li>`).join("")}</ul></details>
  <details class="answer"><summary>解答例</summary>${chips ? `<p class="muted">タップするとターミナルの入力欄に入ります（Enter で実行）。</p><div class="chips">${chips}</div>` : `<p class="muted">目標の一覧が、そのまま設定すべき値です。</p>`}<p><button type="button" class="btn sm" data-act="solve">このミッションを自動で完了させる</button></p></details>`;
}
function renderWs() {
  document.querySelectorAll("#wstabs [data-ws]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.ws === S.ws)));
  ["term", "phys", "virt", "map"].forEach((k) => ($("#pane-" + k).hidden = S.ws !== k));
  const keep = document.activeElement && document.activeElement.id;
  if (S.ws === "phys") $("#pane-phys").innerHTML = renderPhys();
  if (S.ws === "virt") $("#pane-virt").innerHTML = renderVirt();
  if (S.ws === "map") $("#pane-map").innerHTML = renderMap();
  if (S.ws === "term") renderTerm();
  if (keep && keep !== "tcmd") { const el = document.getElementById(keep); if (el && el !== document.activeElement) el.focus({ preventScroll: true }); }
}
// ---- ターミナル ----
function machineState(mid) {
  const m = S.m[mid]; if (!m) return { ok: false, why: mid === "web" ? "tky-web01 はまだ OS が入っていません（物理ラボ P-1〜P-5）。" : "db01 はまだありません（仮想ラボ V-1〜V-5）。" };
  if (mid === "web" && !S.phys.power) return { ok: false, why: "tky-web01 は電源が切れています（物理ラボ P-1 の電源ボタン）。" };
  if (mid === "web" && !S.phys.booted) return { ok: false, why: "tky-web01 は OS が起動していません（物理ラボ P-5 で再起動）。" };
  if (mid === "db") { const vm = vmOf("db"); if (!vm || vm.power !== "on") return { ok: false, why: "db01 はパワーオフです（仮想ラボの仮想マシンでパワーオン）。" }; if (vm.inst.stage === "again" && vm.cdOn) return { ok: false, why: "db01 はインストーラーが起動しています。CD/DVD を切断して再起動します。" }; }
  return { ok: true, m };
}
function bootBanner(m) {
  const L = [];
  if (m.boot > 1 || TERMSEEN[m.id] != null) L.push({ c: "sys", t: m.kind === "phys" ? "── 再起動しています（POST → GRUB → カーネル → systemd）──" : "── 再起動しています ──" });
  if (m.emergency) {
    (m.emergencyErr || []).forEach((e) => L.push({ c: "err", t: "[DEPEND] " + e }));
    L.push({ c: "err", t: "[DEPEND] Dependency failed for Local File Systems." });
    L.push({ c: "out", t: 'You are in emergency mode. After logging in, type "journalctl -xb" to view\nsystem logs, "systemctl reboot" to reboot, "systemctl default" or "exit"\nto boot into default mode.' });
    if (!m.users.root.pw) L.push({ c: "sys", t: "（実機では root をロックしていると「Cannot open access to console, the root account is locked.」と出て、ここでシェルに入れません。演習環境では root のシェルを開きます。root にコンソール用のパスワードを付けておく運用もあります）" });
    else L.push({ c: "out", t: "Give root password for maintenance\n(or press Control-D to continue): ********" });
    m.user = "root"; m.cwd = "/root";
  } else {
    L.push({ c: "out", t: `\nRocky Linux 9.4 (Blue Onyx)\nKernel 5.14.0-427.13.1.el9_4.x86_64 on an x86_64\n\n${m.hostname} login: ${m.loginUser || m.user}\nPassword: \nLast login: ${new Date().toLocaleString("ja-JP")} on tty1` });
    if (m.loginUser && m.loginUser !== "root" && TERMSEEN[m.id] == null) L.push({ c: "sys", t: `（root はロックされているので ${m.loginUser} でログインしました。管理作業は sudo を付けるか、sudo -i で root になります）` + (m.user === "root" ? "\n（「前提を自動で整える」で作業したので、今は root になっています）" : "") });
  }
  for (const l of L) tline(m.id, l.t, l.c);
  TERMSEEN[m.id] = m.boot;
}
function promptText(m) {
  const rt = RT[m.id] || {};
  if (rt.pend) return rt.pend.text + " ";
  if (rt.sql) return sqlPrompt(rt.sql);
  const h = m.hostname.split(".")[0]; const hm = (m.users[m.user] || {}).home;
  const d = m.cwd === hm ? "~" : m.cwd === "/" ? "/" : baseOf(m.cwd);
  return `[${m.user}@${h} ${d}]${m.user === "root" ? "#" : "$"}`;
}
function renderTerm() {
  const mids = ["web", "db"].filter((k) => S.m[k]);
  if (!S.termMid || !S.m[S.termMid]) S.termMid = mids[0] || null;
  $("#tbar").innerHTML = (mids.length ? mids.map((k) => `<button type="button" class="mchip${S.termMid === k ? " cur" : ""}" data-act="term-pick" data-arg="${k}" aria-pressed="${S.termMid === k}">${esc(S.m[k].hostname.split(".")[0])}<small>${k === "web" ? "物理" : "VM"}</small></button>`).join("") : "") + `<span class="sp"></span><button type="button" class="btn sm" data-act="client">クライアント PC から確認</button><button type="button" class="btn sm" data-act="term-clear">画面クリア</button>`;
  const out = $("#tout"), form = $("#tform");
  const st = S.termMid ? machineState(S.termMid) : { ok: false, why: "まだサーバーがありません。物理ラボ（P-1〜P-5）か仮想ラボ（V-1〜V-5）で作るか、ミッションの「前提を自動で整える」を使います。" };
  if (!st.ok) { out.innerHTML = `<div class="tempty">${esc(st.why)}</div>`; form.hidden = true; $("#tkeys").hidden = true; return; }
  const m = st.m;
  if (TERMSEEN[m.id] !== m.boot) bootBanner(m);
  out.innerHTML = (S.term[m.id] || []).map((l) => `<div class="l ${l.c}">${esc(l.t) || "&nbsp;"}</div>`).join("");
  form.hidden = false; $("#tkeys").hidden = false;
  $("#tprompt").textContent = promptText(m);
  const rt = RT[m.id] || {};
  $("#tcmd").type = rt.pend && rt.pend.secret ? "password" : "text";
  out.scrollTop = out.scrollHeight;
}
function handleResult(m, r) {
  const rt = (RT[m.id] = RT[m.id] || {});
  if (!r) return;
  if (r.clear) S.term[m.id] = [];
  if (r.o) tline(m.id, r.o, "out");
  if (r.e) tline(m.id, r.e, "err");
  if (r.prompt) rt.pend = r.prompt;
  if (r.sql) rt.sql = r.sql;
  if (r.editor) openEditor(m, r.editor);
  if (r.reboot) doReboot(m);
  if (r.power) doPower(m);
}
function doReboot(m) {
  tline(m.id, "\nBroadcast message from root@" + m.hostname + " on pts/0:\n\nThe system will reboot now!", "out");
  RT[m.id] = {};
  if (m.kind === "phys" && S.phys.bmc.iso && S.phys.bios.firstBoot === "仮想メディア（BMC）") { S.phys.booted = false; S.phys.inst.stage = "again"; LABMSG.phys = "再起動したら、仮想メディアのインストーラーが起動しました。ISO をアンマウントするか、起動順序を内蔵ディスクに戻して再起動します。"; toast("tky-web01 がインストーラーから起動しました（物理ラボを確認）"); return; }
  if (m.kind === "vm") { const vm = vmOf(m.id); if (vm && vm.cd && vm.cdOn) { vm.inst.stage = "again"; toast("db01 がインストーラーから起動しました（CD/DVD が接続されたまま）"); return; } }
  bootUp(m);
  if (S.track.l10) S.track.l10.bootAt = Date.now();
}
function doPower(m) { tline(m.id, "（電源を切りました）", "sys"); RT[m.id] = {}; if (m.kind === "phys") { S.phys.power = false; S.phys.posted = false; } else { const vm = vmOf(m.id); if (vm) vm.power = "off"; } }
function runLine(line) {
  const st = machineState(S.termMid); if (!st.ok) return;
  const m = st.m; const rt = (RT[m.id] = RT[m.id] || {});
  const pr = promptText(m);
  if (rt.pend) { const p = rt.pend; rt.pend = null; tline(m.id, pr + (p.secret ? "" : line), "cmd"); handleResult(m, p.fn(line)); }
  else if (rt.sql) { tline(m.id, pr + line, "cmd"); const r = rt.sql.srv.mysql ? sqlLine(rt.sql, line) : { exit: true, o: "" }; if (r.o) tline(m.id, r.o, "out"); if (r.e) tline(m.id, r.e, "err"); if (r.exit) rt.sql = null; }
  else { tline(m.id, pr + " " + line, "cmd"); if (line.trim()) { m.history.push(line); if (m.history.length > 300) m.history.shift(); } rt.hi = null; handleResult(m, shell(m, line)); }
  const vm = m.kind === "vm" && vmOf(m.id); if (vm && vm.snaps.length && m.history.length > vm.snaps[vm.snaps.length - 1].hist) S.track.snapChanged = true;
  renderAll();
}
function complete(m, val) {
  const sp = val.lastIndexOf(" "); const head = val.slice(0, sp + 1), last = val.slice(sp + 1);
  let cands;
  if (!head.trim() || /(\||&&|;|sudo)\s*$/.test(head)) cands = Object.keys(CMD).filter((c) => c.startsWith(last) && c.length > 1);
  else {
    const hm = (m.users[m.user] || {}).home || "/";
    const di = last.lastIndexOf("/"); const dir = di >= 0 ? last.slice(0, di + 1) : ""; const base = last.slice(di + 1);
    const abs = normPath(m.cwd, dir || ".", hm);
    cands = Object.keys(m.fs).filter((k) => k !== abs && parentOf(k) === abs && baseOf(k).startsWith(base) && (base.startsWith(".") || !baseOf(k).startsWith("."))).sort().map((k) => dir + baseOf(k) + (m.fs[k].t === "d" ? "/" : ""));
  }
  if (!cands.length) return val;
  if (cands.length === 1) return head + cands[0] + (cands[0].endsWith("/") ? "" : " ");
  let pre = cands[0]; for (const c of cands) while (!c.startsWith(pre)) pre = pre.slice(0, -1);
  if (pre.length <= last.length) { tline(m.id, promptText(m) + " " + val, "cmd"); tline(m.id, cands.map((c) => c.replace(/.*\/(?=.)/, "")).join("  "), "out"); renderTerm(); }
  return head + pre;
}
function termKey(e) {
  const st = machineState(S.termMid); if (!st.ok) return; const m = st.m; const rt = (RT[m.id] = RT[m.id] || {}); const inp = $("#tcmd");
  const k = e.key || e;
  if (k === "ArrowUp" || k === "ArrowDown") { if (rt.pend || rt.sql) return; const h = m.history; if (!h.length) return; if (e.preventDefault) e.preventDefault(); rt.hi = rt.hi == null ? h.length : rt.hi; rt.hi = Math.max(0, Math.min(h.length, rt.hi + (k === "ArrowUp" ? -1 : 1))); inp.value = h[rt.hi] || ""; }
  else if (k === "Tab") { if (e.preventDefault) e.preventDefault(); if (!rt.pend && !rt.sql) inp.value = complete(m, inp.value); }
  else if (k === "CtrlC" || (e.ctrlKey && k === "c" && !window.getSelection().toString())) { if (e.preventDefault) e.preventDefault(); tline(m.id, promptText(m) + " " + inp.value + "^C", "cmd"); inp.value = ""; rt.pend = null; if (rt.sql) rt.sql.buf = ""; renderTerm(); }
  else if (e.ctrlKey && k === "l") { e.preventDefault(); S.term[m.id] = []; renderTerm(); }
  else if (e.ctrlKey && k === "d" && rt.sql) { e.preventDefault(); rt.sql = null; tline(m.id, "Bye", "out"); renderTerm(); }
}
// ---- エディタ ----
function openEditor(m, ed) { RT[m.id].ed = { m, ed }; $("#ed-title").textContent = (ed.isNew ? "[新規] " : "") + ed.path; $("#ed-ro").textContent = ed.ro ? "読み取り専用（sudo vi で開き直します）" : ""; const ta = $("#ed-ta"); ta.value = ed.text; $("#ed").hidden = false; ta.focus(); ta.setSelectionRange(0, 0); ta.scrollTop = 0; }
function closeEditor(saveIt) {
  const st = machineState(S.termMid); const rt = st.ok ? RT[st.m.id] : null; const cur = rt && rt.ed; $("#ed").hidden = true;
  if (!cur) return;
  rt.ed = null;
  if (saveIt) { const er = saveEditor(cur.m, cur.ed, $("#ed-ta").value); if (er) tline(cur.m.id, `E212: 書き込めません：${er}`, "err"); else tline(cur.m.id, `"${cur.ed.path}" ${$("#ed-ta").value.split("\n").length}L 書き込みました`, "sys"); }
  else tline(cur.m.id, "（変更を破棄して閉じました）", "sys");
  renderAll(); $("#tcmd").focus();
}

// ---- イベント ----
function onAct(act, arg, el) {
  const ms = MI[S.cur];
  if (act === "pick") { S.cur = arg; const m = MI[arg]; if (m.open) m.open(); openWs(m);  }
  else if (act === "ws") S.ws = arg;
  else if (act === "open-ws") { openWs(ms); if (S.ws === "term") setTimeout(() => $("#tcmd") && $("#tcmd").focus(), 0); $("#work").scrollIntoView({ block: "start", behavior: "smooth" }); }
  else if (act === "prep") { const before = MISSIONS.filter((m) => missionDone(m.id)).length; prepare(S.cur); if (ms.open) ms.open(); const after = MISSIONS.filter((m) => missionDone(m.id)).length; toast(`前提を整えました（自動で完了：${after - before} 個）`); openWs(ms); }
  else if (act === "solve") { prepare(S.cur); if (ms.brk && !S.track["brk_" + ms.id]) { ms.brk(); S.track["brk_" + ms.id] = true; } if (ms.open) ms.open(); ms.solve(); toast(`${ms.id} を自動で完了させました`); openWs(ms); }
  else if (act === "brk") { prepare(S.cur); ms.brk(); S.track["brk_" + ms.id] = true; delete S.done[ms.id]; S.ws = "term"; S.termMid = ms.mid; if (S.m[ms.mid] && TERMSEEN[ms.mid] === S.m[ms.mid].boot) tline(ms.mid, `── 障害が発生しました：${ms.title} ──`, "sys"); toast("障害が発生しました。原因を探して直します"); }
  else if (act === "client") { const r = clientCheck(); const mid = S.m[S.termMid] ? S.termMid : null; const t = `client-pc$ curl http://tky-web01.lab.local/ → ${r.ok ? "200 OK（tky-web01 のページが見えました）" : r.e ? r.e.replace(/\n/g, " ") : r.code + (r.code === 403 ? " Forbidden" : r.code === 200 ? " OK（ただし tky-web01 の文字がありません）" : "")}`; if (mid) tline(mid, t, r.ok ? "sys" : "err"); toast(r.ok ? "クライアント PC から表示できました" : "クライアント PC から見えません"); }
  else if (act === "chip") { S.ws = "term"; if (ms.mid && S.m[ms.mid]) S.termMid = ms.mid; renderAll(); const i = $("#tcmd"); if (i) { i.value = arg; i.focus(); } return; }
  else if (act === "term-pick") { S.termMid = arg; }
  else if (act === "term-clear") { if (S.termMid) S.term[S.termMid] = []; }
  else if (act === "tkey") { if (arg === "Enter") return $("#tform").requestSubmit(); termKey(arg === "CtrlC" ? "CtrlC" : { key: arg }); $("#tcmd").focus(); if (arg !== "CtrlC") return; }
  else if (act === "ed-save") return closeEditor(true);
  else if (act === "ed-quit") return closeEditor(false);
  else if (act === "reset") { if (el.dataset.armed !== "1") { el.dataset.armed = "1"; el.textContent = "本当に最初から？もう一度押す"; setTimeout(() => { el.dataset.armed = ""; el.textContent = "最初からやり直す"; }, 4000); return; } S = freshState(); TERMSEEN = {}; for (const k in RT) delete RT[k]; LABMSG = { phys: "", virt: "" }; toast("最初の状態に戻しました"); }
  else if (act.startsWith("vm-install:")) ACT.__vmInstall(+act.split(":")[1]);
  else if (ACT[act]) ACT[act](arg);
  renderAll();
}
function openWs(ms) { if (ms.ws) { S.ws = ms.ws; S.ui[ms.ws] = ms.tab; } else { S.ws = "term"; if (S.m[ms.mid]) S.termMid = ms.mid; } }
function onBind(el) {
  let v;
  if (el.dataset.arr) { const a = getP(el.dataset.arr); const i = a.indexOf(el.value); if (el.checked && i < 0) a.push(el.value); if (!el.checked && i >= 0) a.splice(i, 1); a.sort(); v = a; }
  else if (el.dataset.uiarr) { const k = el.dataset.uiarr; const a = (S.ui[k] = S.ui[k] || []); const i = a.indexOf(el.value); if (el.checked && i < 0) a.push(el.value); if (!el.checked && i >= 0) a.splice(i, 1); }
  else {
    v = el.type === "checkbox" ? el.checked : el.dataset.num && el.value !== "" ? +el.value : el.value;
    if (el.value === "true" || el.value === "false") v = el.value === "true";
    if (el.dataset.bind) { if (el.dataset.bind === "phys.raid.hs") v = el.value === "" ? null : +el.value; setP(el.dataset.bind, v); }
    else if (el.dataset.ui) { const ks = el.dataset.ui.split("."); let o = S.ui; while (ks.length > 1) { const k = ks.shift(); o = o[k] = o[k] || {}; } o[ks[0]] = v; }
  }
  const b = el.dataset.bind || el.dataset.arr || "";
  if (b.startsWith("virt.esx") && !/ntp/.test(b)) S.virt.esx.tested = null;
  if (b.startsWith("phys.bios.")) S.phys.bios.saved = false;
  if (b === "phys.raid.hs" && v != null) { S.phys.raid.disks.forEach((d) => { if (d.state === "ホットスペア") d.state = "未構成"; }); S.phys.raid.disks[v].state = "ホットスペア"; }
  if (b === "phys.raid.hs" && v == null) S.phys.raid.disks.forEach((d) => { if (d.state === "ホットスペア") d.state = "未構成"; });
}
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-act]"); if (!t || t.disabled) return;
  if (t.matches('input[type="checkbox"]')) { onAct(t.dataset.act, t.dataset.arg, t); return; }
  e.preventDefault(); onAct(t.dataset.act, t.dataset.arg, t);
});
document.addEventListener("change", (e) => {
  const el = e.target; if (!el.matches("[data-bind],[data-arr],[data-ui],[data-uiarr]")) return;
  onBind(el);
  const isText = el.tagName === "INPUT" && el.type !== "checkbox";
  if (isText) { checkDone(); renderTop(); renderList(); renderMission(); save(); }
  else setTimeout(renderAll, 0);
});
document.addEventListener("input", (e) => { const el = e.target; if (el.matches('input[data-ui]:not([type="checkbox"])')) onBind(el); });
$("#tform").addEventListener("submit", (e) => { e.preventDefault(); const i = $("#tcmd"); const v = i.value; i.value = ""; runLine(v); i.focus(); });
$("#tcmd").addEventListener("keydown", termKey);
$("#ed-ta").addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); closeEditor(true); } if (e.key === "Tab") { e.preventDefault(); const ta = e.target; const s = ta.selectionStart; ta.setRangeText("    ", s, ta.selectionEnd, "end"); } });
$("#tout").addEventListener("click", () => { if (!window.getSelection().toString()) { const i = $("#tcmd"); if (i && !$("#tform").hidden) i.focus({ preventScroll: true }); } });

// ---- 起動 ----
S = load();
TERMSEEN = S.seen || {};
const setHH = () => document.documentElement.style.setProperty("--hh", $(".top").offsetHeight + "px");
setHH(); addEventListener("resize", setHH);
renderAll();
window.__sbx = { get S() { return S; }, MI, missionDone };
