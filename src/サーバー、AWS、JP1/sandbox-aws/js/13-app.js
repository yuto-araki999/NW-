// ===== 画面全体（ミッション・ワークスペース・ターミナル・保存） =====
const KEY = "aws-sandbox-v1";
const $ = (s) => document.querySelector(s);
const RT = {};
let saveT = null;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(A)); } catch (e) { /* 保存できない環境でも動く */ } }, 300); }
function load() {
  let st = null; try { const raw = localStorage.getItem(KEY); if (raw) st = JSON.parse(raw); } catch (e) { st = null; }
  const f = freshAws(); if (!st || st.v !== f.v) return f;
  for (const k of Object.keys(f)) if (!(k in st)) st[k] = f[k];
  return st;
}
function toast(t, ng) { const el = $("#toast"); el.textContent = t; el.className = "toast" + (ng ? " ng" : ""); el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => (el.hidden = true), ng ? 6000 : 3500); }
function tline(mid, t, c = "out") { const b = (A.term[mid] = A.term[mid] || []); for (const l of String(t).replace(/\n$/, "").split("\n")) b.push({ t: l, c }); if (b.length > 500) b.splice(0, b.length - 500); }
function checkDone() {
  const nw = []; for (const ms of MISSIONS) if (!A.done[ms.id] && missionDone(ms.id)) { A.done[ms.id] = true; nw.push(ms.id); }
  if (nw.length === 1) toast(`${nw[0]} 達成！ ${MI[nw[0]].title}`); else if (nw.length > 1) toast(`${nw.length} 個のミッションが達成済みになりました`);
}
function renderAll() { evalAlarms(); checkDone(); renderTop(); renderList(); renderMission(); renderWs(); save(); }
function renderTop() { const n = MISSIONS.filter((m) => A.done[m.id]).length; $("#prog").innerHTML = `<span class="pbar"><i style="width:${Math.round((n / MISSIONS.length) * 100)}%"></i></span><span>${n} / ${MISSIONS.length}</span>`; }
function renderList() {
  $("#mlist").innerHTML = GROUPS.map((g) => `<div class="mgrp"><h3>${g}</h3><div class="mps">${MISSIONS.filter((m) => m.group === g).map((m) => `<button type="button" class="mp${A.cur === m.id ? " cur" : ""}${A.done[m.id] ? " done" : ""}" data-act="pick" data-arg="${m.id}" aria-current="${A.cur === m.id}" title="${esc(m.title)}" aria-label="${m.id} ${esc(m.title)}${A.done[m.id] ? "（達成）" : ""}">${m.id}${A.done[m.id] ? "<i>✓</i>" : ""}</button>`).join("")}</div></div>`).join("");
}
function renderMission() {
  const ms = MI[A.cur]; const gs = goalsState(ms);
  const broken = ms.brk && A.track["brk_" + ms.id];
  const unmet = broken ? [] : (ms.needs || []).filter((n) => !missionDone(n));
  const ix = MISSIONS.indexOf(ms), prev = MISSIONS[ix - 1], next = MISSIONS[ix + 1];
  const where = ms.mid ? `${ms.mid} のターミナルを開く` : `${(PAGES.find((p) => p[0] === ms.page) || ["", "コンソール"])[1]} を開く`;
  const chips = (ms.cmds || []).map((c) => `<button type="button" class="chip" data-act="chip" data-arg="${esc(c)}">${esc(c)}</button>`).join("");
  $("#mdetail").innerHTML = `<div class="mh"><span class="mid big">${ms.id}</span><span class="mg">${ms.group}</span><span class="sp"></span>${prev ? `<button type="button" class="btn sm ghost" data-act="pick" data-arg="${prev.id}" aria-label="前のミッション ${prev.id}">← ${prev.id}</button>` : ""}${next ? `<button type="button" class="btn sm ghost" data-act="pick" data-arg="${next.id}" aria-label="次のミッション ${next.id}">${next.id} →</button>` : ""}</div><h2>${ms.title}</h2>
  <p class="why">${ms.why}</p>${ms.story ? `<p class="story">${ms.story}</p>` : ""}
  ${unmet.length ? `<p class="note warn">先に ${unmet.join("・")} が必要です。自分で進めるか、下のボタンで自動的に整えます。</p>` : ""}
  <ol class="goals">${gs.map((g) => `<li class="${g.ok ? "ok" : ""}${g.opt ? " opt" : ""}"><span class="ck" aria-hidden="true">${g.ok ? "✓" : ""}</span><span>${g.t}</span><span class="sr">${g.ok ? "（達成）" : "（未達成）"}</span></li>`).join("")}</ol>
  <div class="acts">${ms.brk ? `<button type="button" class="btn pri" data-act="brk">${broken ? "もう一度障害を起こす" : "障害を発生させる"}</button>` : ""}<button type="button" class="btn${ms.brk ? "" : " pri"}" data-act="open-ws">${where}</button>${unmet.length ? `<button type="button" class="btn" data-act="prep">前提を自動で整える</button>` : ""}</div>
  <details class="hints"><summary>ヒント（${ms.hints.length}）</summary><ul>${ms.hints.map((h) => `<li>${esc(h).replace(/\n/g, "<br>")}</li>`).join("")}</ul></details>
  <details class="answer"><summary>解答例</summary>${chips ? `<p class="muted">${ms.cmdsNote ? esc(ms.cmdsNote) + "。" : ""}タップすると${ms.id === "C-2" ? "起動画面のユーザーデータ" : "ターミナルの入力欄"}に入ります。&lt; &gt; の部分は自分の値に置き換えます。</p><div class="chips">${chips}</div>` : `<p class="muted">目標の一覧が、そのまま設定すべき値です。</p>`}<p><button type="button" class="btn sm" data-act="solve">このミッションを自動で完了させる</button></p></details>`;
}
function renderWs() {
  const unread = A.mail.filter((m) => !m.read).length;
  $("#wstabs").innerHTML = [["console", "コンソール"], ["term", "ターミナル"], ["browser", "ブラウザ"], ["diagram", "構成図"], ["mail", "受信箱" + (unread ? ` (${unread})` : "")]].map(([k, l]) => `<button type="button" role="tab" data-act="ws" data-arg="${k}" aria-selected="${A.ws === k}" id="tab-${k}">${l}</button>`).join("") + `<span class="sp"></span><span class="clock" title="演習環境の時計">${nowStr().slice(11)}</span><button type="button" class="btn sm" data-act="tick" data-arg="15" title="ヘルスチェック・スケーリング・アラームが進みます">時間を進める +15 分</button><button type="button" class="btn sm" data-act="tick" data-arg="1440">+1 日</button>`;
  ["console", "term", "browser", "diagram", "mail"].forEach((k) => ($("#pane-" + k).hidden = A.ws !== k));
  const keep = document.activeElement && document.activeElement.id; const sc = $("#pane-console").scrollTop;
  if (A.ws === "console") { $("#pane-console").innerHTML = renderConsole(); $("#pane-console").scrollTop = sc; }
  if (A.ws === "browser") $("#pane-browser").innerHTML = renderBrowser();
  if (A.ws === "diagram") $("#pane-diagram").innerHTML = renderDiagram();
  if (A.ws === "mail") $("#pane-mail").innerHTML = renderMail();
  if (A.ws === "term") renderTerm();
  if (keep && keep !== "tcmd") { const el = document.getElementById(keep); if (el && el !== document.activeElement) el.focus({ preventScroll: true }); }
}
// ---- ターミナル ----
function termMachines() { const L = A.instances.filter((i) => i.state !== "terminated" && (A.track.ssm || {})[i.id] && A.m[i.id]).map((i) => i.id); if (A.m.cloudshell) L.push("cloudshell"); return L; }
function machineState(mid) {
  if (mid === "cloudshell") return A.m.cloudshell ? { ok: true, m: A.m.cloudshell } : { ok: false, why: "CloudShell はまだ開いていません。" };
  const i = instOf(mid); if (!i || i.state === "terminated") return { ok: false, why: "このインスタンスは終了しました。" };
  if (i.state !== "running") return { ok: false, why: `${nm(i)} は停止中です（EC2 で開始します）。` };
  return { ok: true, m: A.m[mid] };
}
function promptText(m) {
  const rt = RT[m.id] || {}; if (rt.pend) return rt.pend.text + " "; if (rt.sql) return sqlPrompt(rt.sql);
  if (m.sh && m.user === "ssm-user" && !m.userStack.length) return "sh-5.2$";
  const h = m.hostname.split(".")[0]; const hm = (m.users[m.user] || {}).home; const d = m.cwd === hm ? "~" : m.cwd === "/" ? "/" : baseOf(m.cwd);
  return `[${m.user}@${h} ${d}]${m.user === "root" ? "#" : "$"}`;
}
function renderTerm() {
  const L = termMachines(); if (!L.includes(A.termMid)) A.termMid = L[0] || null;
  $("#tbar").innerHTML = L.map((k) => `<button type="button" class="mchip${A.termMid === k ? " cur" : ""}" data-act="term-pick" data-arg="${k}" aria-pressed="${A.termMid === k}">${k === "cloudshell" ? "CloudShell" : esc(nm(instOf(k)))}<small>${k === "cloudshell" ? "" : esc(instOf(k).az.slice(-2))}</small></button>`).join("") + `<span class="sp"></span><button type="button" class="btn sm" data-act="term-clear">画面クリア</button>`;
  const out = $("#tout"), form = $("#tform");
  const st = A.termMid ? machineState(A.termMid) : { ok: false, why: "開いているセッションはありません。EC2 のインスタンス一覧の「接続」か、Systems Manager の「セッションを開始」でサーバーに入ります。AWS CLI だけを使うなら CloudShell を開きます。" };
  if (!st.ok) { out.innerHTML = `<div class="tempty">${esc(st.why)}</div>`; form.hidden = true; $("#tkeys").hidden = true; return; }
  const m = st.m;
  if ((A.seen[m.id] || 0) < m.boot && m.boot > 1) tline(m.id, "── インスタンスが再起動しました（Session Manager で入り直しています）──", "sys");
  A.seen[m.id] = m.boot;
  out.innerHTML = (A.term[m.id] || []).map((l) => `<div class="l ${l.c}">${esc(l.t) || "&nbsp;"}</div>`).join("");
  form.hidden = false; $("#tkeys").hidden = false; $("#tprompt").textContent = promptText(m);
  const rt = RT[m.id] || {}; $("#tcmd").type = rt.pend && rt.pend.secret ? "password" : "text";
  out.scrollTop = out.scrollHeight;
}
function handleResult(m, r) {
  const rt = (RT[m.id] = RT[m.id] || {}); if (!r) return;
  if (r.clear) A.term[m.id] = [];
  if (r.o) tline(m.id, r.o, "out"); if (r.e) tline(m.id, r.e, "err"); if (r.note) tline(m.id, "（" + r.note + "）", "sys");
  if (r.prompt) rt.pend = r.prompt; if (r.sql) rt.sql = r.sql; if (r.editor) openEditor(m, r.editor);
  if (r.reboot) { tline(m.id, "\nBroadcast message from root: The system will reboot now!\n\nExiting session with sessionId: " + whoShort() + "-" + hex(12) + ".", "out"); RT[m.id] = {}; bootUp(m); const i = instOf(m.id); if (i) { const d = doOp(() => ssmOpen(i, true)); if (!d.ok) tline(m.id, d.e, "err"); } }
  if (r.power) { RT[m.id] = {}; const i = instOf(m.id); if (i) stopInst(i); tline(m.id, "（インスタンスがシャットダウンしました。EC2 の状態は「停止済み」になります）", "sys"); }
}
function runLine(line) {
  const st = machineState(A.termMid); if (!st.ok) return; const m = st.m; const rt = (RT[m.id] = RT[m.id] || {}); const pr = promptText(m);
  if (rt.pend) { const p = rt.pend; rt.pend = null; tline(m.id, pr + (p.secret ? "" : line), "cmd"); handleResult(m, p.fn(line)); }
  else if (rt.sql) { tline(m.id, pr + line, "cmd"); const r = sqlLine(rt.sql, line); if (r.o) tline(m.id, r.o, "out"); if (r.e) tline(m.id, r.e, "err"); if (r.exit) rt.sql = null; }
  else { tline(m.id, pr + " " + line, "cmd"); if (line.trim()) { m.history.push(line); if (m.history.length > 300) m.history.shift(); } rt.hi = null; const r = shell(m, line); if (r.note === undefined && r.o === undefined) {} handleResult(m, r); }
  renderAll();
}
function complete(m, val) {
  const sp = val.lastIndexOf(" "); const head = val.slice(0, sp + 1), last = val.slice(sp + 1); let cands;
  if (!head.trim() || /(\||&&|;|sudo)\s*$/.test(head)) cands = Object.keys(CMD).filter((c) => c.startsWith(last) && c.length > 1);
  else { const hm = (m.users[m.user] || {}).home || "/"; const di = last.lastIndexOf("/"); const dir = di >= 0 ? last.slice(0, di + 1) : ""; const base = last.slice(di + 1); const abs = normPath(m.cwd, dir || ".", hm); cands = Object.keys(m.fs).filter((k) => k !== abs && parentOf(k) === abs && baseOf(k).startsWith(base) && (base.startsWith(".") || !baseOf(k).startsWith("."))).sort().map((k) => dir + baseOf(k) + (m.fs[k].t === "d" ? "/" : "")); }
  if (!cands.length) return val; if (cands.length === 1) return head + cands[0] + (cands[0].endsWith("/") ? "" : " ");
  let pre = cands[0]; for (const c of cands) while (!c.startsWith(pre)) pre = pre.slice(0, -1);
  if (pre.length <= last.length) { tline(m.id, promptText(m) + " " + val, "cmd"); tline(m.id, cands.map((c) => c.replace(/.*\/(?=.)/, "")).join("  "), "out"); renderTerm(); }
  return head + pre;
}
function termKey(e) {
  const st = machineState(A.termMid); if (!st.ok) return; const m = st.m; const rt = (RT[m.id] = RT[m.id] || {}); const inp = $("#tcmd"); const k = e.key || e;
  if (k === "ArrowUp" || k === "ArrowDown") { if (rt.pend || rt.sql) return; const h = m.history; if (!h.length) return; if (e.preventDefault) e.preventDefault(); rt.hi = rt.hi == null ? h.length : rt.hi; rt.hi = Math.max(0, Math.min(h.length, rt.hi + (k === "ArrowUp" ? -1 : 1))); inp.value = h[rt.hi] || ""; }
  else if (k === "Tab") { if (e.preventDefault) e.preventDefault(); if (!rt.pend && !rt.sql) inp.value = complete(m, inp.value); }
  else if (k === "CtrlC" || (e.ctrlKey && k === "c" && !window.getSelection().toString())) { if (e.preventDefault) e.preventDefault(); tline(m.id, promptText(m) + " " + inp.value + "^C", "cmd"); inp.value = ""; rt.pend = null; if (rt.sql) rt.sql.buf = ""; const i = instOf(m.id); if (i && i.load > 50) { i.load = 0; tline(m.id, "（stress-ng を止めました）", "sys"); } renderTerm(); }
  else if (e.ctrlKey && k === "l") { e.preventDefault(); A.term[m.id] = []; renderTerm(); }
}
function openEditor(m, ed) { RT[m.id].ed = { m, ed }; $("#ed-title").textContent = (ed.isNew ? "[新規] " : "") + ed.path; $("#ed-ro").textContent = ed.ro ? "読み取り専用（sudo vi で開き直します）" : ""; const ta = $("#ed-ta"); ta.value = ed.text; $("#ed").hidden = false; ta.focus(); ta.setSelectionRange(0, 0); ta.scrollTop = 0; }
function closeEditor(saveIt) { const st = machineState(A.termMid); const rt = st.ok ? RT[st.m.id] : null; const cur = rt && rt.ed; $("#ed").hidden = true; if (!cur) return; rt.ed = null; if (saveIt) { const er = saveEditor(cur.m, cur.ed, $("#ed-ta").value); if (er) tline(cur.m.id, `E212: 書き込めません：${er}`, "err"); else tline(cur.m.id, `"${cur.ed.path}" ${$("#ed-ta").value.split("\n").length}L 書き込みました`, "sys"); } else tline(cur.m.id, "（変更を破棄して閉じました）", "sys"); renderAll(); $("#tcmd").focus(); }

// ---- 操作 ----
function openWs(ms) {
  if (ms.mid) { const i = INST(ms.mid) || A.instances.find((x) => x.state === "running" && A.m[x.id] && x.vpc === (PV() || {}).id); if (i && ssmStatus(i).ok) { const r = doOp(() => { if (!(A.track.ssm || {})[i.id]) { ssmOpen(i); tline(i.id, `Starting session with SessionId: ${whoShort()}-${hex(17)}`, "sys"); } }); A.ws = "term"; A.termMid = i.id; if (!r.ok) toast(r.e, true); return; } A.ws = "console"; A.page = "ssm"; return; }
  A.ws = "console"; A.page = ms.page || "home"; if (ms.tab) (A.ui.tab = A.ui.tab || {})[ms.page] = ms.tab;
}
const MACT = {
  pick(a) { A.cur = a; const m = MI[a]; openWs(m); },
  ws(a) { A.ws = a; },
  "open-ws"() { openWs(MI[A.cur]); setTimeout(() => { if (A.ws === "term" && $("#tcmd")) $("#tcmd").focus(); }, 0); $("#work").scrollIntoView({ block: "start", behavior: "smooth" }); },
  prep() { const before = MISSIONS.filter((m) => missionDone(m.id)).length; prepare(A.cur); const after = MISSIONS.filter((m) => missionDone(m.id)).length; toast(`前提を整えました（自動で完了：${after - before} 個）`); openWs(MI[A.cur]); },
  solve() { const ms = MI[A.cur]; prepare(A.cur); if (ms.brk && !A.track["brk_" + ms.id]) { ms.brk(); A.track["brk_" + ms.id] = true; } const r = doOp(() => ms.solve()); toast(r.ok ? `${ms.id} を自動で完了させました` : r.e, !r.ok); openWs(ms); },
  brk() { const ms = MI[A.cur]; prepare(A.cur); const r = doOp(() => ms.brk()); if (!r.ok) return toast(r.e, true); A.track["brk_" + ms.id] = true; delete A.done[ms.id]; toast("障害が発生しました。原因を探して直します"); openWs(ms); },
  chip(a) { const ms = MI[A.cur]; if (ms.id === "C-2") { A.ws = "console"; A.page = "ec2"; (A.ui.tab = A.ui.tab || {}).ec2 = "inst"; F("launch").userData = a; (A.ui.open = A.ui.open || {}).launch = true; toast("ユーザーデータを起動画面に入れました"); return; } openWs(ms); if (A.ws !== "term") { toast("先にサーバーへ接続します（Session Manager）", true); return; } renderAll(); const i = $("#tcmd"); if (i) { i.value = a; i.focus(); } return "noRender"; },
  "term-pick"(a) { A.termMid = a; },
  "term-clear"() { if (A.termMid) A.term[A.termMid] = []; },
  tkey(a) { if (a === "Enter") { $("#tform").requestSubmit(); return "noRender"; } termKey(a === "CtrlC" ? "CtrlC" : { key: a }); $("#tcmd").focus(); return a === "CtrlC" ? "" : "noRender"; },
  "ed-save"() { closeEditor(true); return "noRender"; },
  "ed-quit"() { closeEditor(false); return "noRender"; },
  reset(a, el) { if (el.dataset.armed !== "1") { el.dataset.armed = "1"; el.textContent = "本当に最初から？もう一度押す"; setTimeout(() => { el.dataset.armed = ""; el.textContent = "最初からやり直す"; }, 4000); return "noRender"; } A = freshAws(); for (const k in RT) delete RT[k]; MSG = { t: "", k: "" }; toast("最初の状態に戻しました"); },
};
function onAct(act, arg, el) {
  if (MACT[act]) { const r = MACT[act](arg, el); if (r !== "noRender") renderAll(); return; }
  if (CA[act]) {
    const r = doOp(() => CA[act](arg, el));
    if (r.ok && act === "ssmStart") tline(A.termMid, `Starting session with SessionId: ${whoShort()}-${hex(17)}`, "sys");
    MSG = r.ok ? { t: r.r || "", k: "ok" } : { t: r.e, k: "ng" };
    if (!r.ok && el && el.type === "checkbox") el.checked = !el.checked;
    if (r.ok && r.r) toast(r.r); if (!r.ok) toast(r.e, true);
    renderAll();
  }
}
function onBind(el) {
  if (el.dataset.f) { const [f, k] = el.dataset.f.split("."); let v = el.type === "checkbox" ? el.checked : el.value; F(f)[k] = v; return; }
  if (el.dataset.farr) { const [f, k] = el.dataset.farr.split("."); const a = (F(f)[k] = F(f)[k] || []); const i = a.indexOf(el.value); if (el.checked && i < 0) a.push(el.value); if (!el.checked && i >= 0) a.splice(i, 1); return; }
  if (el.dataset.ui) { A.ui[el.dataset.ui] = el.value; return; }
}
document.addEventListener("click", (e) => { const t = e.target.closest("[data-act]"); if (!t || t.disabled) return; if (t.matches('input[type="checkbox"]')) { onAct(t.dataset.act, t.dataset.arg, t); return; } e.preventDefault(); onAct(t.dataset.act, t.dataset.arg, t); });
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.dataset.act2) { const r = doOp(() => CA2[el.dataset.act2](el.dataset.arg, el.value)); toast(r.ok ? r.r : r.e, !r.ok); renderAll(); return; }
  if (el.dataset.page) { A.page = el.value; MSG = { t: "", k: "" }; renderAll(); return; }
  if (!el.matches("[data-f],[data-farr],[data-ui]")) return;
  onBind(el);
  const isText = (el.tagName === "INPUT" && el.type !== "checkbox") || el.tagName === "TEXTAREA";
  if (!isText) setTimeout(renderAll, 0); else { save(); }
});
document.addEventListener("input", (e) => { const el = e.target; if (el.matches('input[data-f]:not([type="checkbox"]),textarea[data-f],input[data-ui]')) onBind(el); });
document.addEventListener("toggle", (e) => { const el = e.target; if (el.dataset && el.dataset.open) { (A.ui.open = A.ui.open || {})[el.dataset.open] = el.open; save(); } }, true);
document.addEventListener("submit", (e) => { if (e.target.id === "bform") { e.preventDefault(); A.ui.url = $("#burl").value; browserGo(A.ui.url); renderAll(); } });
$("#tform").addEventListener("submit", (e) => { e.preventDefault(); const i = $("#tcmd"); const v = i.value; i.value = ""; runLine(v); i.focus(); });
$("#tcmd").addEventListener("keydown", termKey);
$("#ed-ta").addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); closeEditor(true); } if (e.key === "Tab") { e.preventDefault(); const ta = e.target; const s = ta.selectionStart; ta.setRangeText("    ", s, ta.selectionEnd, "end"); } });
$("#tout").addEventListener("click", () => { if (!window.getSelection().toString()) { const i = $("#tcmd"); if (i && !$("#tform").hidden) i.focus({ preventScroll: true }); } });
// ---- 起動 ----
A = load();
for (const i of A.instances) if (i.state !== "terminated" && !A.m[i.id] && AMIS.find((x) => x.id === i.ami).os === "al2023") A.m[i.id] = newEc2Machine(i);
const setHH = () => document.documentElement.style.setProperty("--hh", $(".top").offsetHeight + "px");
setHH(); addEventListener("resize", setHH);
renderAll();
window.__sbx = { get A() { return A; }, MI, missionDone };
