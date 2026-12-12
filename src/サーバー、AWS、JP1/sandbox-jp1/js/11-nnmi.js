// ===== JP1/NNMi（SNMP でネットワーク機器を検出・監視）と JP1/IM - EG for NNMi =====
function freshNnm(pw) { return { run: false, pw, comm: ["public"], seeds: [], auto: false, nodes: {}, inc: [], incSeq: 0, lastPoll: 0 }; }
const NNM = () => (S.m.nnmi01 && S.m.nnmi01.jp1.nnmi) || null;
jdef("nnmi", "ovstart", (x) => { const nr = needRoot(x, "ovstart"); if (nr) return nr; const n = J(x.m).nnmi; n.run = true; n.lastPoll = S.clock; return R("NNMi のプロセスを起動しています...\novjboss         RUNNING\nnmsdbmgr        RUNNING\nnnmaction       RUNNING\nnnmtrapreceiver RUNNING\n"); });
jdef("nnmi", "ovstop", (x) => { const nr = needRoot(x, "ovstop"); if (nr) return nr; J(x.m).nnmi.run = false; return R("NNMi のプロセスを停止しました。\n"); });
jdef("nnmi", "ovstatus", (x) => { const r = J(x.m).nnmi.run; return R(["ovjboss", "nmsdbmgr", "nnmaction", "nnmtrapreceiver"].map((p) => `object manager name: ${p.padEnd(16)} state: ${r ? "RUNNING" : "NOT_RUNNING"}`).join("\n") + "\n"); });
jdef("nnmi", "nnmversion.ovpl", () => R("JP1/Network Node Manager i 13-00\n"));
// SNMP で機器に問い合わせる
function snmpOk(dev, comm) { return comm === SNMP_COMM; }
function devById(id) { return NWDEV.find((d) => d.id === id || d.ip === id); }
function nnmDiscover() {
  const n = NNM(); const m = S.m.nnmi01; const found = [];
  const targets = new Set();
  for (const s of n.seeds) { const d = devById(s) || NWDEV.find((q) => resolve(m, s) === q.ip); if (d) targets.add(d.id); }
  if (n.auto && [...targets].length) for (const d of NWDEV) targets.add(d.id);
  for (const id of targets) {
    const d = devById(id); const r = reach(m, d.ip);
    const comm = n.comm.find((c) => snmpOk(d, c));
    if (!r.ok) { n.nodes[id] = n.nodes[id] || { id, ip: d.ip, st: "応答なし", snmp: false, ifs: {} }; continue; }
    if (!comm) { n.nodes[id] = { id, ip: d.ip, st: "SNMP 応答なし", snmp: false, ifs: {} }; continue; }
    const node = n.nodes[id] || { id, ip: d.ip, ifs: {} }; node.snmp = true; node.st = "正常"; node.model = d.model; node.kind = d.kind;
    for (const f of d.ifs) node.ifs[f] = node.ifs[f] || "Up";
    n.nodes[id] = node; found.push(id);
  }
  return found;
}
function nnmIncident(node, name, sev, msg) {
  const n = NNM(); const inc = { seq: ++n.incSeq, at: S.clock, node, name, sev, msg, life: "登録済み" }; n.inc.unshift(inc); if (n.inc.length > 100) n.inc.length = 100;
  // JP1/IM - EG for NNMi が JP1 イベントに変換する
  const m = S.m.nnmi01; const eg = m && J(m).imeg;
  if (eg && eg.conv && eg.sev.includes(sev)) registerEvent(m, { id: "00007F01", sev: { Critical: "Critical", Major: "Error", Minor: "Warning", Warning: "Warning", Normal: "Information" }[sev], msg: `[NNMi] ${node} ${msg}`, prod: "/HITACHI/JP1/IMEGNNMI", user: "root", attr: { nnmInc: name } });
  return inc;
}
function nnmStep() {
  const n = NNM(); if (!n || !n.run) return; if (S.clock - (n.lastPoll || 0) < 300000) return; n.lastPoll = S.clock;
  for (const node of Object.values(n.nodes)) {
    if (!node.snmp) continue;
    for (const f of Object.keys(node.ifs)) {
      const down = !!S.net.down[node.id + ":" + f]; const was = node.ifs[f];
      if (down && was === "Up") { node.ifs[f] = "Down"; nnmIncident(node.id, "InterfaceDown", "Minor", `インターフェイス ${f} がダウンしました（ifOperStatus = down）`); }
      if (!down && was === "Down") { node.ifs[f] = "Up"; for (const i of n.inc) if (i.node === node.id && i.name === "InterfaceDown" && i.msg.includes(f) && i.life !== "解決済み") i.life = "解決済み"; nnmIncident(node.id, "InterfaceUp", "Normal", `インターフェイス ${f} が回復しました`); }
    }
    node.st = Object.values(node.ifs).some((v) => v === "Down") ? "警戒域" : "正常";
  }
}
function nnmNextEvent(now) { const n = NNM(); if (!n || !n.run) return null; return (n.lastPoll || now) + 300000; }
