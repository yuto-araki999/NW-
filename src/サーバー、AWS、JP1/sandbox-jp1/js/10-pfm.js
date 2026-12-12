// ===== JP1/PFM（PFM - Manager・Web Console・Agent Option for Platform） =====
const PFM_TMPL = "PFM UNIX Template Alarms 09.10";
function tmplAlarms() { return [
  { name: "CPU Usage", metric: "cpu", unit: "%", err: 90, warn: 80, on: true },
  { name: "Memory Used", metric: "mem", unit: "%", err: 95, warn: 85, on: true },
  { name: "Disk Space", metric: "disk", unit: "%", err: 95, warn: 85, on: true },
]; }
function freshPfm() { return { setup: false, run: false, auto: true, wc: null, agents: {}, tables: { [PFM_TMPL]: { tmpl: true, jp1: false, alarms: tmplAlarms() } }, bind: {}, state: {}, events: [], data: {}, lastAt: 0 }; }
const PFM = () => (S.m.jp1mgr01 && S.m.jp1mgr01.jp1.pfm) || null;
const svcIdOf = (host) => "UA1" + host;
const pfmOnHost = (m) => has(m, "pfmm") || has(m, "pfmb");
jdef("pfmm|pfmb", "jpcspm", (x, a) => {
  const m = x.m; const nr = needRoot(x, "jpcspm"); if (nr) return nr; const sub = a[0];
  const key = a.includes("-key") ? a[a.indexOf("-key") + 1] : null; if (!["start", "stop"].includes(sub) || !key) return E("使用法: jpcspm start -key all  /  jpcspm stop -key all");
  if (has(m, "pfmm")) {
    const p = J(m).pfm;
    if (sub === "start") { if (p.run) return R("サービスはすでに起動しています。\n"); p.run = true; p.setup = true; p.lastAt = S.clock; if (J(m).pfmagt && J(m).pfmagt.agt) pfmAgentStart(m); return R(`PFM - Manager のサービスを起動しました。\n  Name Server / Master Manager / Master Store / Correlator / Trap Generator / View Server / Action Handler / Status Server\n`); }
    if (p.wc && p.wc.run) return E("PFM - Web Console が起動中です。先に停止します（jpcwstop）");
    p.run = false; for (const k of Object.keys(p.agents)) p.agents[k].conn = false; return R("PFM - Manager のサービスを停止しました。\n");
  }
  const g = J(m).pfmagt;
  if (sub === "stop") { g.run = false; const p = PFM(); if (p && p.agents[svcIdOf(hn(m))]) p.agents[svcIdOf(hn(m))].conn = false; return R("PFM のサービスを停止しました。\n"); }
  if (!g.agt) return E("起動するエージェントがありません（PFM - Agent Option for Platform をインストールします）");
  if (!g.mgrhost) return E("接続先の PFM - Manager が設定されていません（jpcconf mgrhost define -host マネージャー名）");
  if (g.run) return R("サービスはすでに起動しています。\n");
  return R(pfmAgentStart(m));
});
function pfmAgentStart(m) {
  const g = J(m).pfmagt; g.run = true; g.ever = true; const mh = has(m, "pfmm") ? hn(m) : g.mgrhost; const id = svcIdOf(hn(m));
  const head = `PFM のサービスを起動しました（Agent Collector ${id} / Agent Store US1${hn(m)} / Action Handler PH1${hn(m)}）。\n`;
  if (pfmLink(m)) return head + `PFM - Manager（${mh}）に接続しました。\n`;
  g.standalone = true; const c = has(m, "pfmm") ? { ok: true } : tcpConnect(m, mh, 22285);
  const why = !c.ok ? c.e : !(PFM() && PFM().run) ? "PFM - Manager が起動していません" : `${mh} は PFM - Manager のホストではありません`;
  return head + `（注意）PFM - Manager（${mh}）に接続できないため、スタンドアロンモードで起動しました：${why}\nマネージャーに接続できるようになると、自動で接続し直します（演習環境では時計が 1 分進むごとに再接続を試みます）。\n`;
}
jdef("pfmm|pfmb", "jpcconf", (x, a) => {
  const m = x.m; const g = J(m).pfmagt;
  if (a[0] === "mgrhost" && a[1] === "display") return R(`PFM - Manager のホスト名: ${has(m, "pfmm") ? hn(m) : (g && g.mgrhost) || "（未設定）"}\n`);
  if (a[0] === "mgrhost" && a[1] === "define") { const nr = needRoot(x, "jpcconf"); if (nr) return nr; if (has(m, "pfmm")) return E("PFM - Manager のホストでは実行しません"); const h = a.includes("-host") ? a[a.indexOf("-host") + 1] : null; if (!h) return E("使用法: jpcconf mgrhost define -host PFM-Managerのホスト名"); if (g.run) return E("PFM のサービスが起動中です。jpcspm stop -key all で停止してから実行します"); g.mgrhost = h; g.standalone = false; return R(`接続先の PFM - Manager を ${h} に設定しました。\n`); }
  if (a[0] === "agent" && a[1] === "list") return R(g && g.agt ? "unix\n" : "（エージェントはありません）\n");
  if (a[0] === "port" || a[0] === "host" || a[0] === "inst") return R("（演習環境ではこの設定は既定のまま使います）\n");
  return E("使用法: jpcconf mgrhost define -host ホスト名 | jpcconf mgrhost display");
});
jdef("pfmm|pfmb", "jpctool", (x, a) => {
  const m = x.m; if (a[0] !== "service" || a[1] !== "list") return E("使用法: jpctool service list -id \"*\" -host \"*\"");
  let t = "Host Name   ServiceID          Service Name       PID    Port   Status\n----------  -----------------  -----------------  -----  -----  --------\n";
  const row = (h, id, nm, ok) => (t += `${h.padEnd(10)}  ${id.padEnd(17)}  ${nm.padEnd(17)}  ${ok ? String(7000 + id.length * 13) : "".padEnd(5)}  ${ok ? String(22000 + id.length * 7) : "".padEnd(5)}  ${ok ? "Active" : "Inactive"}\n`);
  if (has(m, "pfmm")) {
    const p = J(m).pfm; const h = hn(m);
    [["PN1001", "Name Server"], ["PM1001", "Master Manager"], ["PS1001", "Master Store"], ["PE1001", "Correlator"], ["PC1001", "Trap Generator"], ["PP1" + h, "View Server"], ["PH1" + h, "Action Handler"]].forEach(([id, nm]) => row(h, id, nm, p.run));
    for (const [id, ag] of Object.entries(p.agents)) { const am = S.m[ag.host]; const live = p.run && ag.conn && am && J(am).pfmagt && J(am).pfmagt.run; row(ag.host, id, "Agent Collector", live); row(ag.host, "US1" + ag.host, "Agent Store", live); }
    return R(t);
  }
  const g = J(m).pfmagt; if (g.agt) { row(hn(m), svcIdOf(hn(m)), "Agent Collector", g.run); row(hn(m), "US1" + hn(m), "Agent Store", g.run); }
  row(hn(m), "PH1" + hn(m), "Action Handler", g.run); return R(t);
});
jdef("pfmwc", "jpcwstart", (x) => { const nr = needRoot(x, "jpcwstart"); if (nr) return nr; const p = J(x.m).pfm; if (!p) return E("PFM - Manager と同じホストで使います（演習環境）"); if (!p.run) return E("PFM - Manager が起動していません（jpcspm start -key all）"); p.wc = p.wc || {}; p.wc.run = true; p.wc.auto = true; return R("PFM - Web Console を起動しました（http://" + hn(x.m) + ":20358/PFMWebConsole/login.do）。\n"); });
jdef("pfmwc", "jpcwstop", (x) => { const p = J(x.m).pfm; if (p && p.wc) p.wc.run = false; return R("PFM - Web Console を停止しました。\n"); });
// ---- 性能データの収集とアラーム ----
function baseCpu(h) { return { jp1mgr01: 22, ap01: 18, ap02: 15, db01: 28, nnmi01: 12 }[h] || 15; }
function sample(m) {
  const h = hn(m); const t = S.clock; const wob = Math.sin(t / 900000 + h.length) * 4 + (h.charCodeAt(0) % 3);
  const busy = AJS() && AJS().gens.some((g) => g.st === "実行中" && Object.values(g.jobs).some((j) => j.st === "実行中" && j.host === h)) ? 25 : 0;
  const cpu = Math.max(1, Math.min(100, (m.load || baseCpu(h) + wob + busy)));
  const used = (m.fs["/var/log/shop/huge.dat"] ? 40 : 0);
  return { t, cpu: Math.round(cpu * 10) / 10, mem: Math.round((48 + (busy ? 12 : 0) + (m.load ? 10 : 0) + wob) * 10) / 10, disk: Math.min(99, 41 + used + (h === "db01" ? 12 : 0)) };
}
// エージェントは定期的にマネージャー（jpcconf mgrhost で指定したホスト）へつなぎに行く
function pfmLink(am) {
  const g = J(am).pfmagt; if (!g || !g.run || !g.agt) return false;
  const p = PFM(); if (!p || !p.run) return false;
  let ok = false;
  if (has(am, "pfmm")) ok = true; else if (g.mgrhost) { const c = tcpConnect(am, g.mgrhost, 22285); ok = c.ok && c.dst === MGR(); }
  const id = svcIdOf(hn(am));
  if (ok) { p.agents[id] = p.agents[id] || { host: hn(am), prod: "Agent for Platform (UNIX)", since: S.clock }; p.agents[id].conn = true; g.standalone = false; }
  else if (p.agents[id]) p.agents[id].conn = false;
  return ok;
}
function pfmStep() {
  const p = PFM(); if (!p || !p.run) return;
  if (S.clock - (p.lastAt || 0) < 60000) return; p.lastAt = S.clock;
  for (const am of Object.values(S.m)) pfmLink(am);
  for (const [id, ag] of Object.entries(p.agents)) {
    const am = S.m[ag.host]; const g = am && J(am).pfmagt; if (!g || !g.run || !ag.conn) continue;
    const c = am === MGR() ? { ok: true } : tcpConnect(am, hn(MGR()), 22285); if (!c.ok) continue;
    const s = sample(am); (p.data[ag.host] = p.data[ag.host] || []).push(s); if (p.data[ag.host].length > 240) p.data[ag.host].shift();
    const tn = p.bind[id]; const tb = tn && p.tables[tn]; if (!tb) continue;
    const st = (p.state[id] = p.state[id] || {});
    for (const al of tb.alarms) {
      if (!al.on) continue; const v = s[al.metric]; const ns = v >= al.err ? "EXCEPTION" : al.warn != null && v >= al.warn ? "WARNING" : "OK";
      const prev = st[al.name] || "OK"; if (ns === prev) continue; st[al.name] = ns;
      const sev = { EXCEPTION: "Error", WARNING: "Warning", OK: "Information" }[ns];
      const msg = `${al.name} が${{ EXCEPTION: "異常", WARNING: "警告", OK: "正常" }[ns]}になりました（${al.metric === "cpu" ? "CPU 使用率" : al.metric === "mem" ? "メモリー使用率" : "ディスク使用率"} ${v}${al.unit}、しきい値 警告 ${al.warn} / 異常 ${al.err}）[${tn}]`;
      p.events.unshift({ at: S.clock, host: ag.host, id, alarm: al.name, st: ns, v, msg }); if (p.events.length > 100) p.events.length = 100;
      if (tb.jp1) registerEvent(am, { id: "00004840", sev, msg: `${ag.host} ${msg}`, prod: "/HITACHI/JP1/PFM/ALARM_EVENT", user: "root", attr: { alarm: al.name } });
    }
  }
}
function pfmNextEvent(now) { const p = PFM(); if (!p || !p.run) return null; return (p.lastAt || now) + 60000; }
function pfmCopyTable(src, name) { const p = PFM(); if (!p.tables[src]) throw new Error("コピー元のアラームテーブルがありません"); if (!/^[A-Za-z0-9_-]{1,64}$/.test(name || "")) throw new Error("アラームテーブル名は英数字・_・- で指定します（例: LAB_UNIX）"); if (p.tables[name]) throw new Error("同じ名前のアラームテーブルがあります"); p.tables[name] = { tmpl: false, jp1: false, alarms: clone(p.tables[src].alarms) }; }
