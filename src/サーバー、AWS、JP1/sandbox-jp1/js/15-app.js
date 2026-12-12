// ===== 画面全体（ミッション・作業場所・ターミナル・時計・保存） =====
const KEY = "jp1-sandbox-v1";
const $ = (s) => document.querySelector(s);
const RT = {};
let saveT = null, autoT = null;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 保存できない環境でも動く */ } }, 300); }
function load() {
  let st = null; try { const raw = localStorage.getItem(KEY); if (raw) st = JSON.parse(raw); } catch (e) { st = null; }
  if (!st || st.v !== 3 || !st.m || !st.m.jp1mgr01) return freshState();
  S = st; const f = { done: {}, track: {}, term: {}, seen: {}, ui: { app: "desk", url: "", f: {} }, mail: [], net: { down: {} } };
  for (const k of Object.keys(f)) if (!(k in S)) S[k] = f[k];
  S.ui.f = S.ui.f || {}; S.auto = false;
  return S;
}
function toast(t, ng) { const el = $("#toast"); el.textContent = t; el.className = "toast" + (ng ? " ng" : ""); el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => (el.hidden = true), ng ? 6000 : 3500); }
function tline(mid, t, c = "out") { const b = (S.term[mid] = S.term[mid] || []); for (const l of String(t).replace(/\n$/, "").split("\n")) b.push({ t: l, c }); if (b.length > 500) b.splice(0, b.length - 500); }
function checkDone() {
  const nw = []; for (const ms of MISSIONS) if (!S.done[ms.id] && missionDone(ms.id)) { S.done[ms.id] = true; nw.push(ms.id); }
  if (nw.length === 1) toast(`${nw[0]} 達成！ ${MI[nw[0]].title}`); else if (nw.length > 1) toast(`${nw.length} 個のミッションが達成済みになりました`);
}
function renderAll() { scanTraps(); checkDone(); renderTop(); renderList(); renderMission(); renderWs(); save(); }
function renderTop() { const n = MISSIONS.filter((m) => S.done[m.id]).length; $("#prog").innerHTML = `<span class="pbar"><i style="width:${Math.round((n / MISSIONS.length) * 100)}%"></i></span><span>${n} / ${MISSIONS.length}</span>`; }
function renderList() {
  $("#mlist").innerHTML = GROUPS.map((g) => `<div class="mgrp"><h3>${g}</h3><div class="mps">${MISSIONS.filter((m) => m.group === g).map((m) => `<button type="button" class="mp${S.cur === m.id ? " cur" : ""}${S.done[m.id] ? " done" : ""}" data-act="pick" data-arg="${m.id}" aria-current="${S.cur === m.id}" title="${esc(m.title)}" aria-label="${m.id} ${esc(m.title)}${S.done[m.id] ? "（達成）" : ""}">${m.id}${S.done[m.id] ? "<i>✓</i>" : ""}</button>`).join("")}</div></div>`).join("");
}
const WHERE = { aview: "運用 PC の AJS3 - View を開く", iview: "運用 PC の IM - View を開く", iov: "ブラウザで統合オペレーション・ビューアーを開く", pfm: "ブラウザで PFM - Web Console を開く", nnmi: "ブラウザで NNMi を開く" };
function renderMission() {
  const ms = MI[S.cur] || MISSIONS[0]; const gs = goalsState(ms);
  const broken = ms.brk && S.track["brk_" + ms.id];
  const unmet = (ms.needs || []).filter((n) => !missionDone(n));
  const ix = MISSIONS.indexOf(ms), prev = MISSIONS[ix - 1], next = MISSIONS[ix + 1];
  const where = ms.mid ? `${ms.mid} のターミナルを開く` : WHERE[ms.app || ms.page] || "構成図を開く";
  const chips = (ms.cmds || []).map((c) => `<button type="button" class="chip" data-act="chip" data-arg="${esc(c)}">${esc(c)}</button>`).join("");
  $("#mdetail").innerHTML = `<div class="mh"><span class="mid big">${ms.id}</span><span class="mg">${ms.group}</span><span class="sp"></span>${prev ? `<button type="button" class="btn sm ghost" data-act="pick" data-arg="${prev.id}" aria-label="前のミッション ${prev.id}">← ${prev.id}</button>` : ""}${next ? `<button type="button" class="btn sm ghost" data-act="pick" data-arg="${next.id}" aria-label="次のミッション ${next.id}">${next.id} →</button>` : ""}</div><h2>${ms.title}</h2>
  <p class="why">${ms.why}</p>${ms.story ? `<p class="story">${ms.story}</p>` : ""}
  ${unmet.length ? `<p class="note warn">先に ${unmet.join("・")} が必要です。自分で進めるか、下のボタンで自動的に整えます。</p>` : ""}
  <ol class="goals">${gs.map((g) => `<li class="${g.ok ? "ok" : ""}${g.opt ? " opt" : ""}"><span class="ck" aria-hidden="true">${g.ok ? "✓" : ""}</span><span>${g.t}</span><span class="sr">${g.ok ? "（達成）" : "（未達成）"}</span></li>`).join("")}</ol>
  <div class="acts">${ms.brk ? `<button type="button" class="btn pri" data-act="brk">${broken ? "もう一度障害を起こす" : "障害を発生させる"}</button>` : ""}<button type="button" class="btn${ms.brk ? "" : " pri"}" data-act="open-ws">${where}</button>${unmet.length ? `<button type="button" class="btn" data-act="prep">前提を自動で整える</button>` : ""}</div>
  <details class="hints"><summary>ヒント（${ms.hints.length}）</summary><ul>${ms.hints.map((h) => `<li>${esc(h).replace(/\n/g, "<br>")}</li>`).join("")}</ul></details>
  <details class="answer"><summary>解答例</summary>${chips ? `<p class="muted">${ms.cmdsNote ? esc(ms.cmdsNote) + "。" : ""}タップするとターミナルの入力欄に入ります。</p><div class="chips">${chips}</div>` : `<p class="muted">目標の一覧が、そのまま画面で設定する内容です。</p>`}<p><button type="button" class="btn sm" data-act="solve">このミッションを自動で完了させる</button></p></details>`;
}
function clockStr() { const t = jst(S.clock); return `${t.mo}/${t.d}（${DAYJ[t.wd]}）${pad2(t.h)}:${pad2(t.mi)}`; }
function renderWs() {
  const unread = S.mail.filter((m) => !m.read).length;
  $("#wstabs").innerHTML = [["diagram", "構成図"], ["term", "ターミナル"], ["pc", "運用 PC"], ["browser", "ブラウザ"], ["mail", "受信箱" + (unread ? ` (${unread})` : "")]].map(([k, l]) => `<button type="button" role="tab" data-act="ws" data-arg="${k}" aria-selected="${S.ws === k}" id="tab-${k}">${l}</button>`).join("");
  $("#timebar").innerHTML = `<span class="clock" title="演習環境の時計">${clockStr()}</span><button type="button" class="btn sm" data-act="tick" data-arg="1">+1 分</button><button type="button" class="btn sm" data-act="tick" data-arg="10">+10 分</button><button type="button" class="btn sm" data-act="tickNext" title="次にジョブが始まる・終わる時刻まで進めます">次の予定まで</button><label class="chk auto"><input type="checkbox" data-act="auto"${S.auto ? " checked" : ""}><span>自動で進める</span></label>`;
  ["diagram", "term", "pc", "browser", "mail"].forEach((k) => ($("#pane-" + k).hidden = S.ws !== k));
  const keep = document.activeElement && document.activeElement.id; const pane = $("#pane-" + S.ws); const sc = pane ? pane.scrollTop : 0;
  if (S.ws === "pc") $("#pane-pc").innerHTML = renderPc();
  if (S.ws === "browser") $("#pane-browser").innerHTML = renderBrowser();
  if (S.ws === "diagram") $("#pane-diagram").innerHTML = renderDiagram();
  if (S.ws === "mail") $("#pane-mail").innerHTML = renderMail();
  if (S.ws === "term") renderTerm(); else if (pane) pane.scrollTop = sc;
  if (keep && keep !== "tcmd") { const el = document.getElementById(keep); if (el && el !== document.activeElement) el.focus({ preventScroll: true }); }
}
// ---- ターミナル（運用 PC から各サーバーへ SSH で入っている想定） ----
function promptText(m) {
  const rt = RT[m.id] || {}; if (rt.pend) return rt.pend.text + " ";
  const h = m.hostname.split(".")[0]; const hm = (m.users[m.user] || {}).home; const d = m.cwd === hm ? "~" : m.cwd === "/" ? "/" : baseOf(m.cwd);
  return `[${m.user}@${h} ${d}]${m.user === "root" ? "#" : "$"}`;
}
function renderTerm() {
  if (!S.m[S.termMid]) S.termMid = "jp1mgr01";
  $("#tbar").innerHTML = ALLSV.map((k) => `<button type="button" class="mchip${S.termMid === k ? " cur" : ""}" data-act="term-pick" data-arg="${k}" aria-pressed="${S.termMid === k}">${k}<small>${SV[k].ip.split(".").pop()}</small></button>`).join("") + `<span class="sp"></span><button type="button" class="btn sm" data-act="term-clear">画面クリア</button>`;
  const m = S.m[S.termMid]; const out = $("#tout"), form = $("#tform");
  if (m.powerOff) { out.innerHTML = `<div class="tempty">${esc(S.termMid)} の電源が切れています。<br><button type="button" class="btn pri" data-act="powerOn">電源を入れる</button></div>`; form.hidden = true; $("#tkeys").hidden = true; return; }
  if (!(S.term[m.id] || []).length) tline(m.id, `── opepc01 から ${m.id}（${SV[m.id].ip}）に SSH で接続しています。${SV[m.id].role} ──\nLast login: ${fmtT(S.clock)} from 10.10.20.100`, "sys");
  if ((S.seen[m.id] || 0) < m.boot && m.boot > 1) tline(m.id, "── サーバーが再起動しました（SSH で入り直しました）──", "sys");
  S.seen[m.id] = m.boot;
  out.innerHTML = (S.term[m.id] || []).map((l) => `<div class="l ${l.c}">${esc(l.t) || "&nbsp;"}</div>`).join("");
  form.hidden = false; $("#tkeys").hidden = false; $("#tprompt").textContent = promptText(m);
  const rt = RT[m.id] || {}; $("#tcmd").type = rt.pend && rt.pend.secret ? "password" : "text";
  out.scrollTop = out.scrollHeight;
}
function doReboot(m) { tline(m.id, `\nBroadcast message from root@${m.hostname} on pts/0:\n\nThe system will reboot now!`, "out"); RT[m.id] = {}; bootUp(m); }
function handleResult(m, r) {
  const rt = (RT[m.id] = RT[m.id] || {}); if (!r) return;
  if (r.clear) S.term[m.id] = [];
  if (r.o) tline(m.id, r.o, "out"); if (r.e) tline(m.id, r.e, "err");
  if (r.prompt) rt.pend = r.prompt; if (r.editor) openEditor(m, r.editor);
  if (r.reboot) doReboot(m);
  if (r.power) { tline(m.id, "（電源を切りました）", "sys"); RT[m.id] = {}; m.powerOff = true; }
}
function runLine(line) {
  const m = S.m[S.termMid]; if (!m || m.powerOff) return; const rt = (RT[m.id] = RT[m.id] || {}); const pr = promptText(m);
  if (rt.pend) { const p = rt.pend; rt.pend = null; tline(m.id, pr + (p.secret ? "" : line), "cmd"); handleResult(m, p.fn(line)); }
  else { tline(m.id, pr + " " + line, "cmd"); if (line.trim()) { m.history.push(line); if (m.history.length > 300) m.history.shift(); } rt.hi = null; handleResult(m, shell(m, line)); }
  simStep(); renderAll();
}
function complete(m, val) {
  const sp = val.lastIndexOf(" "); const head = val.slice(0, sp + 1), last = val.slice(sp + 1); let cands;
  if (!head.trim() || /(\||&&|;|sudo)\s*$/.test(head)) cands = Object.keys(CMD).filter((c) => c.startsWith(last) && c.length > 1 && (!JCMD[c] || JCMD[c].some((k) => has(m, k))));
  else { const hm = (m.users[m.user] || {}).home || "/"; const di = last.lastIndexOf("/"); const dir = di >= 0 ? last.slice(0, di + 1) : ""; const base = last.slice(di + 1); const abs = normPath(m.cwd, dir || ".", hm); cands = Object.keys(m.fs).filter((k) => k !== abs && parentOf(k) === abs && baseOf(k).startsWith(base) && (base.startsWith(".") || !baseOf(k).startsWith("."))).sort().map((k) => dir + baseOf(k) + (m.fs[k].t === "d" ? "/" : "")); }
  if (!cands.length) return val; if (cands.length === 1) return head + cands[0] + (cands[0].endsWith("/") ? "" : " ");
  let pre = cands[0]; for (const c of cands) while (!c.startsWith(pre)) pre = pre.slice(0, -1);
  if (pre.length <= last.length) { tline(m.id, promptText(m) + " " + val, "cmd"); tline(m.id, cands.map((c) => c.replace(/.*\/(?=.)/, "")).slice(0, 60).join("  "), "out"); renderTerm(); }
  return head + pre;
}
function termKey(e) {
  const m = S.m[S.termMid]; if (!m || m.powerOff) return; const rt = (RT[m.id] = RT[m.id] || {}); const inp = $("#tcmd"); const k = e.key || e;
  if (k === "ArrowUp" || k === "ArrowDown") { if (rt.pend) return; const h = m.history; if (!h.length) return; if (e.preventDefault) e.preventDefault(); rt.hi = rt.hi == null ? h.length : rt.hi; rt.hi = Math.max(0, Math.min(h.length, rt.hi + (k === "ArrowUp" ? -1 : 1))); inp.value = h[rt.hi] || ""; }
  else if (k === "Tab") { if (e.preventDefault) e.preventDefault(); if (!rt.pend) inp.value = complete(m, inp.value); }
  else if (k === "CtrlC" || (e.ctrlKey && k === "c" && !window.getSelection().toString())) { if (e.preventDefault) e.preventDefault(); tline(m.id, promptText(m) + " " + inp.value + "^C", "cmd"); inp.value = ""; rt.pend = null; if (m.load) { m.load = 0; m.loadUntil = 0; tline(m.id, "（stress-ng を止めました）", "sys"); } renderTerm(); }
  else if (e.ctrlKey && k === "l") { e.preventDefault(); S.term[m.id] = []; renderTerm(); }
}
function openEditor(m, ed) { RT[m.id].ed = { m, ed }; $("#ed-title").textContent = (ed.isNew ? "[新規] " : "") + ed.path; $("#ed-ro").textContent = ed.ro ? "読み取り専用（sudo vi で開き直します）" : ""; const ta = $("#ed-ta"); ta.value = ed.text; $("#ed").hidden = false; ta.focus(); ta.setSelectionRange(0, 0); ta.scrollTop = 0; }
function closeEditor(saveIt) { const m = S.m[S.termMid]; const rt = m ? RT[m.id] : null; const cur = rt && rt.ed; $("#ed").hidden = true; if (!cur) return; rt.ed = null; if (saveIt) { const er = saveEditor(cur.m, cur.ed, $("#ed-ta").value); if (er) tline(cur.m.id, `E212: 書き込めません：${er}`, "err"); else tline(cur.m.id, `"${cur.ed.path}" ${$("#ed-ta").value.split("\n").length}L 書き込みました`, "sys"); } else tline(cur.m.id, "（変更を破棄して閉じました）", "sys"); renderAll(); $("#tcmd").focus(); }

// ---- 時計 ----
function nextPlanned() { const c = [ajsNextEvent(S.clock), pfmNextEvent && null].filter((x) => x && x > S.clock); return c.length ? Math.min(...c) : null; }
function setAuto(on) { S.auto = on; clearInterval(autoT); autoT = null; if (on) autoT = setInterval(() => { if (document.hidden) return; tick(60); renderAll(); }, 1500); }

// ---- 操作 ----
const URLS = { iov: QUICK[0][1], pfm: QUICK[1][1], nnmi: QUICK[2][1] };
function openWs(ms) {
  if (ms.mid) { S.ws = "term"; S.termMid = ms.mid; return; }
  if (ms.app) { S.ws = "pc"; S.ui.app = ms.app; return; }
  if (ms.page) { S.ws = "browser"; if (URLS[ms.page]) S.pc.browser.url = URLS[ms.page]; return; }
  S.ws = "diagram";
}
const MACT = {
  pick(a) { S.cur = a; openWs(MI[a]); },
  ws(a) { S.ws = a; },
  "open-ws"() { openWs(MI[S.cur]); setTimeout(() => { if (S.ws === "term" && $("#tcmd")) $("#tcmd").focus({ preventScroll: true }); }, 0); $("#work").scrollIntoView({ block: "start", behavior: "smooth" }); },
  prep() { const before = MISSIONS.filter((m) => missionDone(m.id)).length; prepare(S.cur); const after = MISSIONS.filter((m) => missionDone(m.id)).length; toast(`前提を整えました（自動で完了：${after - before} 個）`); openWs(MI[S.cur]); },
  solve() { const ms = MI[S.cur]; prepare(S.cur); if (ms.brk && !S.track["brk_" + ms.id]) { doOp(() => ms.brk()); S.track["brk_" + ms.id] = true; } const r = doOp(() => ms.solve()); toast(r.ok ? `${ms.id} を自動で完了させました` : r.e, !r.ok); openWs(ms); },
  brk() { const ms = MI[S.cur]; prepare(S.cur); const r = doOp(() => ms.brk()); if (!r.ok) return toast(r.e, true); S.track["brk_" + ms.id] = true; delete S.done[ms.id]; toast("障害が発生しました。原因を探して直します"); openWs(ms); },
  chip(a) { const ms = MI[S.cur]; openWs(ms); if (S.ws !== "term") { S.ws = "term"; } renderAll(); const i = $("#tcmd"); if (i) { i.value = a; i.focus(); } return "noRender"; },
  "term-pick"(a) { S.termMid = a; },
  "term-clear"() { S.term[S.termMid] = []; },
  powerOn() { const m = S.m[S.termMid]; m.powerOff = false; bootUp(m); tline(m.id, "（電源を入れました。起動しました）", "sys"); },
  tkey(a) { if (a === "Enter") { $("#tform").requestSubmit(); return "noRender"; } termKey(a === "CtrlC" ? "CtrlC" : { key: a }); $("#tcmd").focus(); return a === "CtrlC" ? "" : "noRender"; },
  "ed-save"() { closeEditor(true); return "noRender"; },
  "ed-quit"() { closeEditor(false); return "noRender"; },
  tick(a) { tick(+a * 60); toast(`時計を ${a} 分進めました（${clockStr()}）`); },
  tickNext() { const t = nextPlanned(); if (!t) { tick(3600); toast("予定がないので 1 時間進めました"); return; } const d = Math.max(60, Math.ceil((t - S.clock) / 1000)); tick(d); toast(`次の予定（${fmtT(t, { sec: false })}）まで進めました`); },
  auto(a, el) { setAuto(el.checked); toast(el.checked ? "時計を自動で進めます（1.5 秒で 1 分）" : "時計の自動進行を止めました"); },
  reset(a, el) { if (el.dataset.armed !== "1") { el.dataset.armed = "1"; el.textContent = "本当に最初から？もう一度押す"; setTimeout(() => { el.dataset.armed = ""; el.textContent = "最初からやり直す"; }, 4000); return "noRender"; } setAuto(false); freshState(); for (const k in RT) delete RT[k]; toast("最初の状態に戻しました"); },
};
function onAct(act, arg, el) {
  if (MACT[act]) { const r = MACT[act](arg, el); if (r !== "noRender") renderAll(); return; }
  if (CA[act]) { const r = doOp(() => CA[act](arg, el)); if (!r.ok && el && el.type === "checkbox") el.checked = !el.checked; if (r.ok && r.r) toast(r.r); if (!r.ok) toast(r.e, true); renderAll(); }
}
function onBind(el) {
  const sp = (s) => { const i = s.lastIndexOf("."); return [s.slice(0, i), s.slice(i + 1)]; };
  if (el.dataset.f) { const [f, k] = sp(el.dataset.f); F(f)[k] = el.type === "checkbox" ? el.checked : el.value; return; }
  if (el.dataset.farr) { const [f, k] = sp(el.dataset.farr); const cur = fv(f, k, null); const a = (F(f)[k] = Array.isArray(cur) ? cur : [...document.querySelectorAll(`[data-farr="${CSS.escape(el.dataset.farr)}"]:checked`)].map((x) => x.value)); const i = a.indexOf(el.value); if (el.checked && i < 0) a.push(el.value); if (!el.checked && i >= 0) a.splice(i, 1); return; }
  if (el.dataset.ui === "burl") { S.pc.browser.url = el.value; return; }
}
document.addEventListener("click", (e) => { const t = e.target.closest("[data-act]"); if (!t || t.disabled) return; if (t.matches('input[type="checkbox"]')) { onAct(t.dataset.act, t.dataset.arg, t); return; } e.preventDefault(); onAct(t.dataset.act, t.dataset.arg, t); });
document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("g[data-act]")) { e.preventDefault(); onAct(e.target.dataset.act, e.target.dataset.arg, e.target); } });
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.dataset.act2) { const r = doOp(() => CA2[el.dataset.act2](el.dataset.arg, el.value)); if (!r.ok) toast(r.e, true); renderAll(); return; }
  if (!el.matches("[data-f],[data-farr],[data-ui]")) return;
  onBind(el);
  const isText = (el.tagName === "INPUT" && !["checkbox", "radio"].includes(el.type)) || el.tagName === "TEXTAREA";
  if (!isText && !el.dataset.farr && !(el.type === "checkbox")) setTimeout(renderAll, 0); else save();
});
document.addEventListener("input", (e) => { const el = e.target; if (el.matches('input[data-f]:not([type="checkbox"]),textarea[data-f],input[data-ui]')) onBind(el); });
document.addEventListener("submit", (e) => { if (e.target.id === "bform") { e.preventDefault(); S.pc.browser.url = $("#burl").value.trim(); renderAll(); } });
$("#tform").addEventListener("submit", (e) => { e.preventDefault(); const i = $("#tcmd"); const v = i.value; i.value = ""; runLine(v); i.focus(); });
$("#tcmd").addEventListener("keydown", termKey);
$("#ed-ta").addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); closeEditor(true); } if (e.key === "Tab") { e.preventDefault(); const ta = e.target; const s = ta.selectionStart; ta.setRangeText("    ", s, ta.selectionEnd, "end"); } });
$("#tout").addEventListener("click", () => { if (!window.getSelection().toString()) { const i = $("#tcmd"); if (i && !$("#tform").hidden) i.focus({ preventScroll: true }); } });
// ---- 起動 ----
load();
const setHH = () => document.documentElement.style.setProperty("--hh", $(".top").offsetHeight + "px");
setHH(); addEventListener("resize", setHH);
renderAll();
window.__sbx = { get S() { return S; }, MI, missionDone, prepare, doOp, tick };
