// ===== 画面全体（ミッション・作業場所・ターミナル・時計・保存） =====
const KEY = "win-sandbox-v1";
const $ = (s) => document.querySelector(s);
const RT = {};
let saveT = null, autoT = null;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 保存できない環境でも動く */ } }, 300); }
function load() {
  let st = null; try { const raw = localStorage.getItem(KEY); if (raw) st = JSON.parse(raw); } catch (e) { st = null; }
  if (!st || st.v !== 1 || !st.m || !st.m.DC01) return freshState();
  S = st; const f = { done: {}, track: { ran: {}, acc: {} }, term: {}, seen: {}, ui: {}, dhcp: { scopes: {}, sopt: {}, auth: [] } };
  for (const k of Object.keys(f)) if (!(k in S)) S[k] = f[k];
  S.track.ran = S.track.ran || {}; S.track.acc = S.track.acc || {}; S.ui.f = S.ui.f || {}; S.auto = false; S.pcSel = S.pcSel || "PC01";
  for (const id of ALL_IDS) if (!S.m[id]) S.m[id] = mkMachine(id); // あとから増えたサーバー（APP01・HV01）を、保存済みの状態に足す
  if (!S.dfs) S.dfs = { roots: {} };
  return S;
}
function toast(t, ng) { const el = $("#toast"); el.textContent = t; el.className = "toast" + (ng ? " ng" : ""); el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => (el.hidden = true), ng ? 6500 : 3500); }
function tline(mid, t, c = "out") { const b = (S.term[mid] = S.term[mid] || []); for (const l of String(t).replace(/\n$/, "").split("\n")) b.push({ t: l, c }); if (b.length > 600) b.splice(0, b.length - 600); }
function checkDone() {
  const nw = []; for (const ms of MISSIONS) if (!S.done[ms.id] && missionDone(ms.id)) { S.done[ms.id] = true; nw.push(ms.id); }
  if (nw.length === 1) toast(`${nw[0]} 達成！ ${MI[nw[0]].title}`); else if (nw.length > 1) toast(`${nw.length} 個のミッションが達成済みになりました`);
}
function renderAll() { checkDone(); renderTop(); renderList(); renderMission(); renderWs(); save(); }
function renderTop() { const n = MISSIONS.filter((m) => S.done[m.id]).length; $("#prog").innerHTML = `<span class="pbar"><i style="width:${Math.round((n / MISSIONS.length) * 100)}%"></i></span><span>${n} / ${MISSIONS.length}</span>`; }
function renderList() {
  $("#mlist").innerHTML = GROUPS.map((g) => `<div class="mgrp"><h3>${g}</h3><div class="mps">${MISSIONS.filter((m) => m.group === g).map((m) => `<button type="button" class="mp${S.cur === m.id ? " cur" : ""}${S.done[m.id] ? " done" : ""}" data-act="pick" data-arg="${m.id}" aria-current="${S.cur === m.id}" title="${esc(m.title)}" aria-label="${m.id} ${esc(m.title)}${S.done[m.id] ? "（達成）" : ""}">${m.id}${S.done[m.id] ? "<i>✓</i>" : ""}</button>`).join("")}</div></div>`).join("");
}
const TOOLNAME = Object.fromEntries(TOOLS);
function renderMission() {
  const ms = MI[S.cur] || MISSIONS[0]; const gs = goalsState(ms);
  const broken = ms.brk && S.track["brk_" + ms.id];
  const unmet = (ms.needs || []).filter((n) => !missionDone(n));
  const ix = MISSIONS.indexOf(ms), prev = MISSIONS[ix - 1], next = MISSIONS[ix + 1];
  const where = ms.mid ? `${ms.mid} のターミナルを開く` : ms.tool ? `管理ツール（${TOOLNAME[ms.tool]}）を開く` : ms.pc ? `${ms.pc} の画面を開く` : "構成図を開く";
  const chips = (ms.cmds || []).map((c) => `<button type="button" class="chip" data-act="chip" data-arg="${esc(c)}">${esc(c)}</button>`).join("");
  const bl = ms.brkLabel || "障害を発生させる";
  $("#mdetail").innerHTML = `<div class="mh"><span class="mid big">${ms.id}</span><span class="mg">${ms.group}</span><span class="sp"></span>${prev ? `<button type="button" class="btn sm ghost" data-act="pick" data-arg="${prev.id}" aria-label="前のミッション ${prev.id}">← ${prev.id}</button>` : ""}${next ? `<button type="button" class="btn sm ghost" data-act="pick" data-arg="${next.id}" aria-label="次のミッション ${next.id}">${next.id} →</button>` : ""}</div><h2>${ms.title}</h2>
  <p class="why">${ms.why}</p>${ms.story ? `<p class="story">${esc(ms.story)}</p>` : ""}
  ${unmet.length ? `<p class="note warn">先に ${unmet.join("・")} が必要です。自分で進めるか、下のボタンで自動的に整えます。</p>` : ""}
  <ol class="goals">${gs.map((g) => `<li class="${g.ok ? "ok" : ""}${g.opt ? " opt" : ""}"><span class="ck" aria-hidden="true">${g.ok ? "✓" : ""}</span><span>${esc(g.t)}${g.opt ? "（できれば）" : ""}</span><span class="sr">${g.ok ? "（達成）" : "（未達成）"}</span></li>`).join("")}</ol>
  <div class="acts">${ms.brk ? `<button type="button" class="btn pri" data-act="brk">${broken ? "もう一度：" + bl : bl}</button>` : ""}<button type="button" class="btn${ms.brk ? "" : " pri"}" data-act="open-ws">${where}</button>${ms.pc && ms.mid ? `<button type="button" class="btn" data-act="open-pc">${ms.pc} の画面を開く</button>` : ""}${unmet.length ? `<button type="button" class="btn" data-act="prep">前提を自動で整える</button>` : ""}</div>
  <details class="hints"><summary>ヒント（${ms.hints.length}）</summary><ul>${ms.hints.map((h) => `<li>${esc(h).replace(/\n/g, "<br>")}</li>`).join("")}</ul></details>
  <details class="answer"><summary>解答例</summary>${chips ? `<p class="muted">${ms.cmdsNote ? esc(ms.cmdsNote) + "。" : ""}タップするとターミナルの入力欄に入ります（「DC02>」などが付いたものは、そのサーバーのターミナルに入ります）。</p><div class="chips">${chips}</div>` : `<p class="muted">目標の一覧が、そのまま画面で設定する内容です。</p>`}<p><button type="button" class="btn sm" data-act="solve">このミッションを自動で完了させる</button></p></details>`;
}
function clockStr() { const t = jst(S.clock); return `${t.mo}/${t.d}（${DAYJ[t.wd]}）${pad2(t.h)}:${pad2(t.mi)}`; }
const WS = [["diagram", "構成図"], ["term", "ターミナル"], ["tools", "管理ツール"], ["pc", "クライアント PC"]];
function renderWs() {
  $("#wstabs").innerHTML = WS.map(([k, l]) => `<button type="button" role="tab" data-act="ws" data-arg="${k}" aria-selected="${S.ws === k}" id="tab-${k}">${l}</button>`).join("");
  $("#timebar").innerHTML = `<span class="clock" title="演習環境の時計">${clockStr()}</span><button type="button" class="btn sm" data-act="tick" data-arg="10">+10 分</button><button type="button" class="btn sm" data-act="tick" data-arg="60">+1 時間</button><button type="button" class="btn sm" data-act="tickNext" title="どれかのコンピューターが、次にバックグラウンドでグループ ポリシーを更新する時刻まで進めます">次のポリシー更新まで</button><label class="chk auto"><input type="checkbox" data-act="auto"${S.auto ? " checked" : ""}><span>自動で進める</span></label>`;
  for (const [k] of WS) $("#pane-" + k).hidden = S.ws !== k;
  const keep = document.activeElement && document.activeElement.id; const pane = $("#pane-" + S.ws); const sc = pane ? pane.scrollTop : 0;
  if (S.ws === "tools") $("#pane-tools").innerHTML = renderTools();
  if (S.ws === "pc") $("#pane-pc").innerHTML = renderPcPane();
  if (S.ws === "diagram") $("#pane-diagram").innerHTML = renderDiagram();
  if (S.ws === "term") renderTerm(); else if (pane) pane.scrollTop = sc;
  if (keep && keep !== "tcmd") { const el = document.getElementById(keep); if (el && el !== document.activeElement) el.focus({ preventScroll: true }); }
}
// ---- ターミナル（各サーバーの Windows PowerShell。PC はサインイン中のユーザーで動く） ----
function promptText(m) { const rt = RT[m.id] || {}; if (rt.pend) return rt.pend.text; return `PS ${m.cwd}>`; }
const sessKey = (m) => (m.kind === "client" ? (m.sess ? sessName(m) + "@" + m.sess.t : "") : termUser(m)) + "#" + m.boot;
function renderTerm() {
  if (!S.m[S.termMid]) S.termMid = "DC01";
  $("#tbar").innerHTML = ALL_IDS.map((k) => `<button type="button" class="mchip${S.termMid === k ? " cur" : ""}" data-act="term-pick" data-arg="${k}" aria-pressed="${S.termMid === k}">${esc(M(k).name)}<small>${k === M(k).name ? MACH[k].ip.split(".").pop() || "PC" : k}</small></button>`).join("") + `<span class="sp"></span><button type="button" class="btn sm" data-act="term-clear">画面クリア</button>`;
  const m = S.m[S.termMid]; const out = $("#tout"), form = $("#tform");
  const empty = (h) => { out.innerHTML = `<div class="tempty">${h}</div>`; form.hidden = true; $("#tkeys").hidden = true; };
  if (!m.power) return empty(`${esc(m.name)} の電源が切れています。<br><button type="button" class="btn pri" data-act="powerOn">電源を入れる</button>`);
  if (m.kind === "client" && !m.sess) return empty(`${esc(m.name)} には、だれもサインインしていません。<br>PowerShell は、サインインしたユーザーの権限で動きます。<br><button type="button" class="btn pri" data-act="open-pc-sel">クライアント PC の画面でサインインする</button>`);
  const sk = sessKey(m);
  if (S.seen[m.id] !== sk) {
    const adm = termIsAdmin(m);
    tline(m.id, `── ${m.name} の${m.kind === "client" ? "" : "コンソール（リモート デスクトップ）"} Windows PowerShell ${adm ? "（管理者）" : "（管理者ではない）"}・${termUser(m)} ──\nWindows PowerShell\nCopyright (C) Microsoft Corporation. All rights reserved.\n\n新しいクロスプラットフォームの PowerShell をお試しください https://aka.ms/pscore6\n`, "sys");
    S.seen[m.id] = sk;
  }
  out.innerHTML = (S.term[m.id] || []).map((l) => `<div class="l ${l.c}">${esc(l.t) || "&nbsp;"}</div>`).join("");
  form.hidden = false; $("#tkeys").hidden = false; $("#tprompt").textContent = promptText(m);
  const rt = RT[m.id] || {}; $("#tcmd").type = rt.pend && rt.pend.secret ? "password" : "text";
  out.scrollTop = out.scrollHeight;
}
const REBOOT_MSG = { promote: "（Active Directory ドメイン サービスを構成しています… 構成が終わったので再起動します）", join: "（ドメインへの参加を反映するために再起動します）", rename: "（コンピューター名の変更を反映するために再起動します）", restart: "（再起動しています…）" };
function handleResult(m, r) {
  const rt = (RT[m.id] = RT[m.id] || {}); if (!r) return;
  for (const p of r.parts || []) { if (p.clear) S.term[m.id] = []; else tline(m.id, p.t, p.c); }
  if (r.prompt) { const L = r.prompt.text.replace(/\n+$/, "").split("\n"); if (L.length > 1) tline(m.id, L.slice(0, -1).join("\n"), "out"); rt.pend = { text: L[L.length - 1], secret: r.prompt.secret, fn: r.prompt.fn }; }
  if (r.reboot) {
    if (r.reboot === "stop") { tline(m.id, "（シャットダウンしました）", "sys"); RT[m.id] = {}; m.power = false; return; }
    tline(m.id, REBOOT_MSG[r.reboot] || REBOOT_MSG.restart, "sys"); RT[m.id] = {}; bootUp(m);
    tline(m.id, `── ${m.name} が起動しました${m.kind === "client" ? "（サインインし直してください）" : `。${termUser(m)} でサインインし直しました`} ──`, "sys");
    S.seen[m.id] = sessKey(m);
  }
}
function runLine(line) {
  const m = S.m[S.termMid]; if (!m || !m.power || (m.kind === "client" && !m.sess)) return; const rt = (RT[m.id] = RT[m.id] || {}); const pr = promptText(m);
  if (rt.pend) { const p = rt.pend; rt.pend = null; tline(m.id, pr + " " + (p.secret ? "********" : line), "cmd"); handleResult(m, p.fn(line)); }
  else { tline(m.id, pr + " " + line, "cmd"); if (line.trim()) { m.history.push(line); if (m.history.length > 300) m.history.shift(); } rt.hi = null; if (line.trim()) handleResult(m, shell(m, line)); }
  simStep(); renderAll();
}
function complete(m, val) {
  const sp = val.lastIndexOf(" "); const head = val.slice(0, sp + 1), last = val.slice(sp + 1); let cands = [];
  const first = val.trim().split(/\s+/)[0];
  if (!head.trim() || /[|;(]\s*$/.test(head)) cands = Object.values(PS).filter((s) => cmdAvail(m, s) && !s.hidden).map((s) => s.name).filter((n) => nk(n).startsWith(nk(last)));
  else if (last.startsWith("-")) { const spec = lookupCmd(head.trim().split(/[|;(]/).pop().trim().split(/\s+/)[0] || first); if (spec) cands = [...(spec.params || []), ...(spec.sw || [])].map((p) => "-" + p).filter((p) => nk(p).startsWith(nk(last))); }
  if (!cands.length) return val; if (cands.length === 1) return head + cands[0] + " ";
  let pre = cands[0]; for (const c of cands) while (!nk(c).startsWith(nk(pre))) pre = pre.slice(0, -1);
  if (pre.length <= last.length) { tline(m.id, promptText(m) + " " + val, "cmd"); tline(m.id, cands.slice(0, 60).join("  "), "out"); renderTerm(); }
  return head + (pre.length > last.length ? pre : last);
}
function termKey(e) {
  const m = S.m[S.termMid]; if (!m || !m.power) return; const rt = (RT[m.id] = RT[m.id] || {}); const inp = $("#tcmd"); const k = e.key || e;
  if (k === "ArrowUp" || k === "ArrowDown") { if (rt.pend) return; const h = m.history; if (!h.length) return; if (e.preventDefault) e.preventDefault(); rt.hi = rt.hi == null ? h.length : rt.hi; rt.hi = Math.max(0, Math.min(h.length, rt.hi + (k === "ArrowUp" ? -1 : 1))); inp.value = h[rt.hi] || ""; }
  else if (k === "Tab") { if (e.preventDefault) e.preventDefault(); if (!rt.pend) inp.value = complete(m, inp.value); }
  else if (k === "CtrlC" || (e.ctrlKey && k === "c" && !window.getSelection().toString())) { if (e.preventDefault) e.preventDefault(); tline(m.id, promptText(m) + " " + inp.value + "^C", "cmd"); inp.value = ""; rt.pend = null; renderTerm(); }
  else if (e.ctrlKey && k === "l") { e.preventDefault(); S.term[m.id] = []; renderTerm(); }
}

// ---- 時計 ----
function nextPlanned() { const c = Object.values(S.m).filter((m) => m.power && m.dom && m.gp.next > S.clock).map((m) => m.gp.next); return c.length ? Math.min(...c) : null; }
function setAuto(on) { S.auto = on; clearInterval(autoT); autoT = null; if (on) autoT = setInterval(() => { if (document.hidden) return; tick(60); renderAll(); }, 1500); }

// ---- 操作 ----
function openWs(ms) {
  if (ms.mid) { S.ws = "term"; S.termMid = ms.mid; return; }
  if (ms.tool) { S.ws = "tools"; S.ui.tool = ms.tool; return; }
  if (ms.pc) { S.ws = "pc"; S.pcSel = ms.pc; return; }
  S.ws = "diagram";
}
const MACT = {
  pick(a) { S.cur = a; openWs(MI[a]); },
  ws(a) { S.ws = a; },
  "open-ws"() { openWs(MI[S.cur]); setTimeout(() => { if (S.ws === "term" && $("#tcmd")) $("#tcmd").focus({ preventScroll: true }); }, 0); $("#work").scrollIntoView({ block: "start", behavior: "smooth" }); },
  "open-pc"() { S.ws = "pc"; S.pcSel = MI[S.cur].pc; $("#work").scrollIntoView({ block: "start", behavior: "smooth" }); },
  "open-pc-sel"() { S.ws = "pc"; S.pcSel = S.termMid; },
  prep() { const before = MISSIONS.filter((m) => missionDone(m.id)).length; prepare(S.cur); const after = MISSIONS.filter((m) => missionDone(m.id)).length; toast(`前提を整えました（自動で完了：${after - before} 個）`); openWs(MI[S.cur]); },
  solve() { const ms = MI[S.cur]; prepare(S.cur); if (ms.brk && !S.track["brk_" + ms.id]) { doOp(() => ms.brk()); S.track["brk_" + ms.id] = true; } const r = doOp(() => ms.solve()); toast(r.ok ? `${ms.id} を自動で完了させました` : r.e, !r.ok); openWs(ms); },
  brk() { const ms = MI[S.cur]; prepare(S.cur); const r = doOp(() => ms.brk()); if (!r.ok) return toast(r.e, true); S.track["brk_" + ms.id] = true; delete S.done[ms.id]; toast(ms.brkLabel === "状況を用意する" ? "状況を用意しました。目標に沿って進めます" : "障害が発生しました。原因を探して直します"); openWs(ms); },
  chip(a) {
    let cmd = a; const mm = a.match(/^(DC01|DC02|FS01|APP01|HV01|PC01|PC02)> (.*)$/);
    if (mm) { S.termMid = mm[1]; cmd = mm[2]; } else if (MI[S.cur].mid) S.termMid = MI[S.cur].mid;
    S.ws = "term"; renderAll(); const i = $("#tcmd"); if (i && !$("#tform").hidden) { i.value = cmd; i.focus(); } return "noRender";
  },
  "term-pick"(a) { S.termMid = a; },
  "term-clear"() { S.term[S.termMid] = []; S.seen[S.termMid] = ""; },
  powerOn() { const m = S.m[S.termMid]; bootUp(m); tline(m.id, "（電源を入れました。起動しました）", "sys"); },
  tkey(a) { termKey(a === "CtrlC" ? "CtrlC" : { key: a }); $("#tcmd").focus(); return a === "CtrlC" ? "" : "noRender"; },
  tick(a) { tick(+a * 60); toast(`時計を ${a} 分進めました（${clockStr()}）`); },
  tickNext() { const t = nextPlanned(); if (!t) { tick(3600); toast("予定がないので 1 時間進めました"); return; } const d = Math.max(60, Math.ceil((t - S.clock) / 1000)); tick(d); toast(`次のポリシーの更新（${fmtT(t, { sec: false })}）まで進めました`); },
  auto(a, el) { setAuto(el.checked); toast(el.checked ? "時計を自動で進めます（1.5 秒で 1 分）" : "時計の自動進行を止めました"); },
  reset(a, el) { if (el.dataset.armed !== "1") { el.dataset.armed = "1"; el.textContent = "本当に最初から？もう一度押す"; setTimeout(() => { el.dataset.armed = ""; el.textContent = "最初からやり直す"; }, 4000); return "noRender"; } setAuto(false); freshState(); for (const k in RT) delete RT[k]; toast("最初の状態に戻しました"); },
};
const CA = { ...CA_TOOLS, ...CA_PC };
function onAct(act, arg, el) {
  if (MACT[act]) { const r = MACT[act](arg, el); if (r !== "noRender") renderAll(); return; }
  if (CA[act]) { const r = doOp(() => CA[act](arg, el)); if (r.ok && r.r === "__keep") return; if (!r.ok && el && el.type === "checkbox") el.checked = !el.checked; if (r.ok && r.r) toast(r.r); if (!r.ok) toast(r.e, true); simStep(); renderAll(); }
}
function onBind(el) { if (el.dataset.f) { const i = el.dataset.f.lastIndexOf("."); F(el.dataset.f.slice(0, i))[el.dataset.f.slice(i + 1)] = el.type === "checkbox" ? el.checked : el.value; } }
document.addEventListener("click", (e) => { const t = e.target.closest("[data-act]"); if (!t || t.disabled) return; if (t.matches('input[type="checkbox"]')) { onAct(t.dataset.act, t.dataset.arg, t); return; } e.preventDefault(); onAct(t.dataset.act, t.dataset.arg, t); });
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.dataset.act2) { const r = doOp(() => CA2[el.dataset.act2](el.dataset.arg, el.value)); if (!r.ok) toast(r.e, true); else if (r.r) toast(r.r); renderAll(); return; }
  if (!el.matches("[data-f]")) return; onBind(el);
  const isText = (el.tagName === "INPUT" && !["checkbox", "radio"].includes(el.type)) || el.tagName === "TEXTAREA";
  if (!isText && el.type !== "checkbox") setTimeout(renderAll, 0); else save();
});
document.addEventListener("input", (e) => { const el = e.target; if (el.matches('input[data-f]:not([type="checkbox"]),textarea[data-f]')) onBind(el); });
document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.isComposing) return; const el = e.target;
  if (el.closest && el.closest(".signin") && el.tagName === "INPUT") { e.preventDefault(); onBind(el); const bt = el.closest(".signin").querySelector('[data-act="pcSignIn"]'); if (bt) bt.click(); }
  else if (el.closest && el.closest("form[data-addr]")) { e.preventDefault(); onBind(el); onAct("pcGo", "", null); }
});
$("#tform").addEventListener("submit", (e) => { e.preventDefault(); const i = $("#tcmd"); const v = i.value; i.value = ""; runLine(v); i.focus(); });
$("#tcmd").addEventListener("keydown", termKey);
$("#tout").addEventListener("click", () => { if (!window.getSelection().toString()) { const i = $("#tcmd"); if (i && !$("#tform").hidden) i.focus({ preventScroll: true }); } });
// ---- 起動 ----
load();
const setHH = () => document.documentElement.style.setProperty("--hh", $(".top").offsetHeight + "px");
setHH(); addEventListener("resize", setHH);
renderAll();
window.__sbx = { get S() { return S; }, MI, missionDone, prepare, doOp, tick, shell };
