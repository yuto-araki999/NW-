// ===== 物理ラボ・仮想ラボの画面 =====
const getP = (path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), S);
function setP(path, v) { const ks = path.split("."); const last = ks.pop(); const o = ks.reduce((o, k) => o[k], S); o[last] = v; }
const opt = (o, cur) => { const [v, l, dis] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(v) === String(cur) ? " selected" : ""}${dis ? " disabled" : ""}>${esc(l)}</option>`; };
const sel = (id, path, opts, label, num) => `<label class="fld" for="${id}"><span>${label}</span><select id="${id}" data-bind="${path}"${num ? ' data-num="1"' : ""}>${opts.map((o) => opt(o, getP(path))).join("")}</select></label>`;
const inp = (id, path, label, ph = "", o = {}) => `<label class="fld" for="${id}"><span>${label}</span><input id="${id}" data-bind="${path}" value="${esc(getP(path) ?? "")}" placeholder="${esc(ph)}" type="${o.type || "text"}"${o.num ? ' data-num="1" inputmode="decimal"' : o.ip ? ' inputmode="decimal"' : ""} autocomplete="off" autocapitalize="off" spellcheck="false"></label>`;
const chk = (id, path, label) => `<label class="chk" for="${id}"><input type="checkbox" id="${id}" data-bind="${path}"${getP(path) ? " checked" : ""}><span>${label}</span></label>`;
const arrChk = (id, path, val, label) => `<label class="chk" for="${id}"><input type="checkbox" id="${id}" data-arr="${path}" value="${esc(val)}"${(getP(path) || []).includes(val) ? " checked" : ""}><span>${label}</span></label>`;
const btn = (act, label, o = {}) => `<button type="button" class="btn${o.pri ? " pri" : ""}${o.sm ? " sm" : ""}" data-act="${act}"${o.arg != null ? ` data-arg="${esc(o.arg)}"` : ""}${o.dis ? " disabled" : ""}${o.id ? ` id="${o.id}"` : ""}>${label}</button>`;
const note = (t, k = "info") => `<p class="note ${k}">${t}</p>`;
const subtabs = (key, list, cur) => `<div class="subtabs" role="tablist">${list.map(([id, l]) => `<button type="button" role="tab" aria-selected="${id === cur}" data-act="subtab" data-arg="${key}:${id}" id="st-${key}-${id}">${l}</button>`).join("")}</div>`;
let LABMSG = { phys: "", virt: "" };

// ---------------- 物理ラボ ----------------
function renderPhys() {
  const t = S.ui.phys || "rack";
  const body = { rack: physRack, bmc: physBmc, bios: physBios, raid: physRaid, inst: physInst }[t]();
  return subtabs("phys", [["rack", "P-1 ラックと配線"], ["bmc", "P-2 BMC"], ["bios", "P-3 BIOS"], ["raid", "P-4 RAID"], ["inst", "P-5 OS インストール"]], t) + (LABMSG.phys ? `<div class="flash">${LABMSG.phys}</div>` : "") + body;
}
function cableSvg() {
  const c = S.phys.cab, Pp = S.phys;
  const tgt = { "PDU-A": [26, 150], "PDU-B": [614, 150], "SW1 Gi1/0/11": [110, 62], "SW1 Gi1/0/12": [150, 62], "SW2 Gi1/0/11": [290, 62], "SW2 Gi1/0/12": [330, 62], "管理SW Gi1/0/5": [470, 62], "管理SW Gi1/0/6": [510, 62] };
  const src = { psu1: [170, 236], psu2: [470, 236], nic1: [280, 236], nic2: [320, 236], bmc: [380, 236] };
  const col = { psu1: "var(--pow)", psu2: "var(--pow)", nic1: "var(--lan)", nic2: "var(--lan)", bmc: "var(--mgmt)" };
  const lines = Object.entries(c).filter(([, v]) => tgt[v]).map(([k, v]) => { const [x1, y1] = src[k], [x2, y2] = tgt[v]; const my = (y1 + y2) / 2; return `<path d="M${x1} ${y1} C ${x1} ${my}, ${x2} ${my + 20}, ${x2} ${y2}" fill="none" stroke="${col[k]}" stroke-width="4" stroke-linecap="round"/>`; }).join("");
  const sw = (x, name, sub) => `<g><rect x="${x}" y="22" width="150" height="40" rx="6" class="dev"/><text x="${x + 75}" y="40" class="dl">${name}</text><text x="${x + 75}" y="54" class="ds">${sub}</text>${[x + 40, x + 80].map((px) => `<rect x="${px - 6}" y="58" width="12" height="8" class="port"/>`).join("")}</g>`;
  const on = Pp.power;
  return `<svg viewBox="0 0 640 300" class="cable" role="img" aria-label="サーバー背面の配線図">
  ${sw(70, "SW1", "業務 VLAN 10")}${sw(250, "SW2", "業務 VLAN 10")}${sw(430, "管理SW", "管理 VLAN 99")}
  <rect x="8" y="80" width="36" height="200" rx="6" class="pdu"/><text x="26" y="96" class="dl" transform="rotate(0)">A</text><text x="26" y="270" class="ds">PDU</text>
  <rect x="596" y="80" width="36" height="200" rx="6" class="pdu"/><text x="614" y="96" class="dl">B</text><text x="614" y="270" class="ds">PDU</text>
  ${lines}
  <rect x="120" y="226" width="400" height="56" rx="6" class="srv${on ? " on" : ""}"/>
  <text x="320" y="296" class="ds">tky-web01（1U・背面）${S.phys.rackU ? " ／ " + S.phys.rackU : ""}</text>
  ${[["psu1", "PSU1"], ["psu2", "PSU2"], ["nic1", "NIC1"], ["nic2", "NIC2"], ["bmc", "BMC"]].map(([k, l]) => `<rect x="${src[k][0] - 13}" y="${src[k][1] - 4}" width="26" height="16" rx="3" class="port ${c[k] ? "used" : ""}"/><text x="${src[k][0]}" y="${src[k][1] + 30}" class="pl">${l}</text>`).join("")}
  <circle cx="500" cy="244" r="6" class="${on ? "led-on" : "led"}"/>
</svg>`;
}
function physRack() {
  const p = S.phys, c = p.cab;
  const used = (k, v) => Object.entries(c).some(([kk, vv]) => kk !== k && vv === v);
  const lanOpts = (k) => [["", "（未接続）"], ...Object.keys(PORTS).map((v) => [v, v + (used(k, v) ? "（使用中）" : ""), used(k, v)])];
  const pduOpts = [["", "（未接続）"], ["PDU-A", "PDU-A（A 系統）"], ["PDU-B", "PDU-B（B 系統）"]];
  const warn = [];
  if (c.psu1 && c.psu1 === c.psu2) warn.push("PSU が 2 本とも同じ PDU です。その系統が止まると両方止まります。");
  if (c.nic1 && c.nic2 && (PORTS[c.nic1] || {}).sw === (PORTS[c.nic2] || {}).sw) warn.push("NIC が 2 本とも同じスイッチです。スイッチの故障で両方切れます。");
  if (c.bmc && (PORTS[c.bmc] || {}).sw !== "MGMT") warn.push("BMC が業務スイッチにつながっています。管理ネットワーク（VLAN 99）に分けます。");
  if ([c.nic1, c.nic2].some((v) => (PORTS[v] || {}).sw === "MGMT")) warn.push("業務 NIC を管理スイッチにつなぐと、業務 VLAN 10 に入れません。");
  const rack = [["U42", "SW1（業務）", "fix"], ["U41", "SW2（業務）", "fix"], ["U40", "管理SW", "fix"], ["U22", "", "free"], ["U21", "", "free"], ["U20", "", "free"], ["U19", "esx01（既設・仮想化ホスト）", "fix"], ["U18", "storage01（既設・2U）", "fix"], ["U17", "↑", "fix"]];
  return `<div class="two">
  <div class="panel"><h3>ラック（前面）</h3><ol class="rack">${rack.map(([u, n, k]) => `<li class="${k}${p.rackU === u ? " mine" : ""}"><b>${u}</b><span>${p.rackU === u ? "tky-web01（今回のサーバー）" + (p.rails ? "" : " ※未固定") : n || "空き"}</span></li>`).join("")}</ol>
    ${sel("rk-u", "phys.rackU", [["", "（選ぶ）"], "U20", "U21", "U22"], "搭載する位置")}
    ${chk("rk-rail", "phys.rails", "スライドレールで固定し、前面のネジを締めた")}
  </div>
  <div class="panel"><h3>配線（背面）</h3>${cableSvg()}
    <div class="grid2">${sel("cb-psu1", "phys.cab.psu1", pduOpts, "PSU1（電源ユニット 1）")}${sel("cb-psu2", "phys.cab.psu2", pduOpts, "PSU2（電源ユニット 2）")}${sel("cb-nic1", "phys.cab.nic1", lanOpts("nic1"), "NIC1 = ens1f0（25GbE）")}${sel("cb-nic2", "phys.cab.nic2", lanOpts("nic2"), "NIC2 = ens1f1（25GbE）")}${sel("cb-bmc", "phys.cab.bmc", lanOpts("bmc"), "BMC 専用ポート（1GbE）")}</div>
    ${warn.map((w) => note(w, "warn")).join("")}
    <div class="row">${btn("phys-power", p.power ? "電源ボタン（シャットダウン）" : "電源ボタンを押す", { pri: !p.power })}<span class="muted">${p.power ? "電源オン" + (p.booted ? "・OS 起動済み" : p.posted ? "・POST 完了" : "") : "電源オフ"}</span></div>
    ${p.power && p.posted && !p.booted ? `<pre class="post">POST: CPU 1 x Xeon Gold 6430 ... OK
POST: メモリ 64 GB (4 x 16 GB DDR5) ... OK
PERC H965i: 物理ディスク 6 台を検出
BMC: ファームウェア 7.10 / 管理ポート ${c.bmc ? "リンクアップ" : "リンクなし"}
起動デバイス: ${esc(p.bios.firstBoot)} ${p.raid.vds.length ? "" : "… 起動可能な OS がありません"}</pre>` : ""}
  </div></div>`;
}
function physBmc() {
  const p = S.phys, b = p.bmc;
  if (!p.cab.psu1 && !p.cab.psu2) return note("BMC は電源ケーブルさえつながっていれば（サーバー本体が電源オフでも）動きます。まず P-1 で電源ケーブルをつなぎます。", "warn");
  return `<div class="panel bmcui"><div class="bmc-h"><b>BMC Web コンソール</b><span>${bmcUp() ? "https://" + esc(b.ip) + " に接続中" : "初期設定（前面の管理 LCD／ローカルコンソールから）"}</span></div>
  ${b.pwChanged ? note("root の初期パスワードは変更済みです。", "ok") : `<div class="grid2"><label class="fld" for="bmc-pw1"><span>root の新しいパスワード（8 文字以上）</span><input id="bmc-pw1" type="password" autocomplete="new-password"></label><label class="fld" for="bmc-pw2"><span>もう一度</span><input id="bmc-pw2" type="password" autocomplete="new-password"></label></div><div class="row">${btn("bmc-pw", "パスワードを変更", { pri: true })}<span class="muted">初期パスワード：calvin（機種ごとに既定値が公開されています）</span></div>`}
  <h3>ネットワーク設定（IPv4・固定）</h3>
  <div class="grid2">${inp("bmc-ip", "phys.bmc.ip", "IP アドレス", "192.168.99.11", { ip: 1 })}${inp("bmc-mask", "phys.bmc.mask", "サブネットマスク", "255.255.255.0", { ip: 1 })}${inp("bmc-gw", "phys.bmc.gw", "ゲートウェイ", "192.168.99.1", { ip: 1 })}${inp("bmc-ntp", "phys.bmc.ntp", "NTP サーバー", "192.168.10.123", { ip: 1 })}</div>
  <div class="row">${btn("bmc-apply", "適用", { pri: true })}<span class="muted">${bmcUp() ? "管理 PC（192.168.99.0/24）から届きます" : (PORTS[p.cab.bmc] || {}).sw !== "MGMT" ? "BMC ポートが管理スイッチにつながっていません" : "管理セグメント 192.168.99.0/24 の IP を設定します"}</span></div></div>`;
}
function physBios() {
  const p = S.phys, b = p.bios;
  if (!p.power) return note("電源を入れて、POST 中に F2 キーで BIOS（System Setup）に入ります。P-1 で電源を入れてください。", "warn");
  const row = (id, key, label, opts) => `<div class="tui-row"><label for="${id}">${label}</label><select id="${id}" data-bind="phys.bios.${key}">${opts.map((o) => opt(o, b[key])).join("")}</select></div>`;
  return `<div class="tui bios"><div class="tui-h">System Setup ─ システム BIOS 設定</div>
  ${row("bi-bm", "bootMode", "起動モード", ["Legacy BIOS (CSM)", "UEFI"])}
  ${row("bi-sb", "secureBoot", "セキュアブート", ["無効", "有効"])}
  ${row("bi-fb", "firstBoot", "起動順序（最初のデバイス）", ["内蔵ディスク（RAID）", "仮想メディア（BMC）", "PXE（ネットワーク）"])}
  ${row("bi-pp", "profile", "システムプロファイル（電源）", ["省電力（OS 制御）", "バランス", "パフォーマンス"])}
  ${row("bi-ac", "acRecovery", "AC 電源復旧時の動作", ["電源オフのまま", "電源オン", "前回の状態に戻す"])}
  ${row("bi-vt", "vt", "仮想化テクノロジー（VT-x）", ["無効", "有効"])}
  ${b.bootMode !== "UEFI" && b.secureBoot === "有効" ? `<p class="tui-warn">セキュアブートは UEFI モードでのみ有効になります</p>` : ""}
  <div class="tui-f">${btn("bios-save", "F10：保存して再起動", { pri: true })}<span>${b.saved ? "保存済み" : "未保存の変更があります"}</span></div></div>`;
}
function physRaid() {
  const p = S.phys, r = p.raid;
  if (!p.power) return note("電源を入れて、POST 中に RAID コントローラーの設定画面に入ります（P-1）。", "warn");
  const free = r.disks.filter((d) => d.state === "未構成");
  const pick = S.ui.raidPick || [];
  const lv = S.ui.raidLv || "RAID1";
  const rule = RAID_RULE[lv];
  const okN = pick.length >= rule.min && (!rule.max || pick.length <= rule.max) && (!rule.even || pick.length % 2 === 0);
  const eff = (vd) => vd.slots.map((i) => (vd.repl || {})[i] ?? i);
  return `<div class="tui raid"><div class="tui-h">PERC H965i ─ 構成ユーティリティ</div>
  <table class="tt"><thead><tr><th>スロット</th><th>ディスク</th><th>容量</th><th>状態</th><th>選択</th></tr></thead><tbody>
  ${r.disks.map((d) => `<tr><td>${d.slot}</td><td>${d.label}</td><td class="num">${gib(d.size)}</td><td class="${d.state === "故障" ? "bad" : ""}">${d.state}</td><td>${d.state === "未構成" ? `<input type="checkbox" aria-label="ディスク ${d.slot} を選ぶ" data-act="raid-pick" data-arg="${d.slot}"${pick.includes(d.slot) ? " checked" : ""}>` : ""}</td></tr>`).join("")}</tbody></table>
  <div class="tui-row"><label for="rd-lv">RAID レベル</label><select id="rd-lv" data-ui="raidLv">${Object.keys(RAID_RULE).map((k) => opt(k, lv)).join("")}</select></div>
  <div class="tui-row"><label for="rd-wb">書き込みポリシー</label><select id="rd-wb" data-ui="raidWb">${opt(["wb", "ライトバック（キャッシュ保護あり）"], S.ui.raidWb || "wt")}${opt(["wt", "ライトスルー"], S.ui.raidWb || "wt")}</select></div>
  <p class="tui-info">選択 ${pick.length} 本 → ${okN ? `使える容量 ${gib(vdCap(lv, pick))}・耐障害 ${rule.tol} 本` : `${lv} には ${rule.min} 本以上${rule.max ? `（${rule.max} 本まで）` : ""}${rule.even ? "・偶数本" : ""}が必要`}</p>
  <div class="tui-f">${btn("raid-create", "仮想ディスク（VD）を作成", { pri: true, dis: !okN })}</div>
  <h4>仮想ディスク</h4>
  ${r.vds.length ? `<table class="tt"><thead><tr><th>名前</th><th>レベル</th><th>ディスク</th><th>容量</th><th>書き込み</th><th>状態</th><th></th></tr></thead><tbody>${r.vds.map((v) => `<tr><td>${v.name}${r.boot === v.name ? " ★起動" : ""}</td><td>${v.level}</td><td>${eff(v).join(", ")}</td><td class="num">${gib(v.cap)}</td><td>${v.wb ? "ライトバック" : "ライトスルー"}</td><td class="${/最適/.test(vdState(v)) ? "" : "bad"}">${vdState(v)}</td><td>${btn("raid-del", "削除", { sm: 1, arg: v.name, dis: p.booted })}</td></tr>`).join("")}</tbody></table>` : `<p class="tui-info">まだありません</p>`}
  <div class="tui-row"><label for="rd-hs">グローバルホットスペア</label><select id="rd-hs" data-bind="phys.raid.hs" data-num="1">${opt(["", "なし"], r.hs ?? "")}${r.disks.filter((d) => d.state === "未構成" || d.state === "ホットスペア").map((d) => opt([d.slot, `ディスク ${d.slot}（${d.label}）`], r.hs ?? "")).join("")}</select></div>
  <div class="tui-row"><label for="rd-boot">起動デバイス</label><select id="rd-boot" data-bind="phys.raid.boot">${opt(["", "未設定"], r.boot || "")}${r.vds.map((v) => opt(v.name, r.boot || "")).join("")}</select></div>
  <div class="tui-f">${btn("raid-fail", "★ ディスク 1 を故障させる", { dis: !r.vds.some((v) => v.slots.includes(1)) || r.failed != null })}${r.failed != null ? btn("raid-replace", "故障ディスクを交換する", { pri: true }) : ""}</div>
  ${r.failed != null ? `<p class="tui-warn">ディスク ${r.failed} が故障。${r.hs == null && !r.rebuilt ? "ホットスペアがないので劣化のまま運転中。交換するまで次の 1 本の故障でデータを失います。" : "ホットスペアで再構築が完了し、冗長性が戻りました。"}</p>` : ""}
  </div>`;
}
function instHub(I, base, ctx) {
  const probs = instProblems(I, ctx);
  const parts = I.part === "custom" ? `<table class="tt parts"><thead><tr><th>マウントポイント</th><th>サイズ（GiB）</th><th></th></tr></thead><tbody>${I.parts.map((x, i) => `<tr><td><select aria-label="マウントポイント" id="${base.replace(/\./g, "-")}-pm${i}" data-bind="${base}.parts.${i}.mnt">${["/", "/boot", "/boot/efi", "/var", "/home", "/tmp", "/var/log", "swap"].map((o) => opt(o, x.mnt)).join("")}</select></td><td><input aria-label="サイズ" id="${base.replace(/\./g, "-")}-ps${i}" data-bind="${base}.parts.${i}.size" data-num="1" inputmode="decimal" value="${x.size}"></td><td>${btn("part-del", "削除", { sm: 1, arg: base + ":" + i })}</td></tr>`).join("")}</tbody></table><div class="row">${btn("part-add", "＋ 行を追加", { sm: 1, arg: base })}<span class="muted">合計 ${gib(I.parts.reduce((a, x) => a + (+x.size || 0), 0))} ／ ${gib(ctx.cap)}（残りは LVM の空き）</span></div>` : `<p class="muted">自動：${autoLayout(ctx.cap, ctx.uefi ? "UEFI" : "BIOS").map((x) => x.mnt + " " + gib(x.size)).join("・")}</p>`;
  const id = (s) => base.replace(/\./g, "-") + "-" + s;
  return `<div class="ana"><div class="ana-h"><b>インストールの概要</b><span>Rocky Linux 9.4</span></div>
  <div class="spokes">
   <section><h4>地域設定</h4>${sel(id("lang"), base + ".lang", ["日本語", "English"], "言語")}${sel(id("tz"), base + ".tz", ["America/New_York", "Asia/Tokyo", "UTC", "Asia/Singapore"], "時刻と日付（タイムゾーン）")}</section>
   <section><h4>ソフトウェア</h4>${sel(id("soft"), base + ".soft", ["サーバー (GUI 使用)", "サーバー", "最小限のインストール", "ワークステーション"], "ソフトウェアの選択")}</section>
   <section class="wide"><h4>システム</h4>${sel(id("dest"), base + ".dest", [["", "（選んでください）"], ...ctx.disks.map((d) => [d.id, d.label])], "インストール先")}${sel(id("part"), base + ".part", [["auto", "自動構成"], ["custom", "カスタム"]], "ストレージの構成")}${parts}</section>
   <section><h4>ネットワークとホスト名</h4>${inp(id("host"), base + ".hostname", "ホスト名", "localhost.localdomain")}<p class="muted">NIC：${ctx.nic}（今は DHCP のまま。IP は構築後に設定）</p></section>
   <section><h4>ユーザーの設定</h4>${chk(id("rlock"), base + ".rootLock", "root アカウントをロック")}${I.rootLock ? "" : inp(id("rpw"), base + ".rootPw", "root パスワード", "", { type: "password" }) + chk(id("rssh"), base + ".rootSsh", "パスワードによる root SSH ログインを許可")}${inp(id("un"), base + ".user.name", "ユーザー名", "admin01")}${inp(id("upw"), base + ".user.pw", "パスワード（8 文字以上）", "", { type: "password" })}${chk(id("uadm"), base + ".user.admin", "このユーザーを管理者にする（wheel）")}</section>
  </div>
  ${probs.length ? `<ul class="probs">${probs.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : note("問題はありません。インストールを開始できます。", "ok")}
  <div class="row">${btn(ctx.act, "インストールの開始", { pri: true, dis: probs.length > 0 })}</div></div>`;
}
function physInst() {
  const p = S.phys, I = p.inst;
  if (!p.raid.vds.length) return note("インストール先がありません。P-4 で RAID の仮想ディスクを作ります。", "warn");
  const media = `<div class="panel"><h3>BMC 仮想コンソール</h3><div class="row">${p.bmc.iso ? `<span class="pill ok">仮想メディア：Rocky-9.4-x86_64-minimal.iso</span>${btn("iso-off", "ISO をアンマウント", { sm: 1 })}` : btn("iso-on", "ISO を仮想メディアにマウント", { pri: !p.booted, dis: !bmcUp() })}${btn("phys-reboot", "サーバーを再起動", { pri: I.stage === "done" })}${!p.booted && I.stage === "off" ? btn("phys-f11", "F11：ワンタイムブート（仮想メディア）", { dis: !p.bmc.iso }) : ""}</div>${!bmcUp() ? note("BMC に管理 PC から届かないので、仮想コンソールを開けません（P-2）。", "warn") : ""}</div>`;
  let main = "";
  if (I.stage === "inst") main = instHub(I, "phys.inst", { cap: (p.raid.vds.find((v) => v.name === I.dest) || { cap: 0 }).cap, uefi: p.bios.bootMode === "UEFI", disks: p.raid.vds.map((v) => ({ id: v.name, label: `${v.name}：PERC ${v.level} ${gib(v.cap)}${v.name === "VD1" ? "（データ用）" : ""}` })), nic: "ens1f0 / ens1f1", act: "phys-install" });
  else if (I.stage === "done") main = note("インストールが完了しました。「サーバーを再起動」で内蔵ディスクから起動します。ISO と起動順序に注意。", "ok");
  else if (p.booted) main = `<div class="panel"><pre class="post">Rocky Linux 9.4 (Blue Onyx)
Kernel 5.14.0-427.13.1.el9_4.x86_64 on an x86_64

${esc(W() ? W().hostname : "localhost")} login: _</pre><div class="row">${btn("open-term", "ターミナルで操作する", { pri: true, arg: "web" })}</div></div>`;
  else main = note(I.msg || "仮想メディアに ISO をつなぎ、仮想メディアから起動するとインストーラーが開きます。", I.msg ? "warn" : "info");
  return media + main;
}

// ---------------- 仮想ラボ ----------------
function renderVirt() {
  const t = S.ui.virt || "dcui";
  const body = { dcui: virtDcui, net: virtNet, storage: virtStorage, vms: virtVms }[t]();
  return subtabs("virt", [["dcui", "V-1 DCUI"], ["net", "V-2 ネットワーク"], ["storage", "V-3 ストレージ"], ["vms", "V-4〜6 仮想マシン"]], t) + (LABMSG.virt ? `<div class="flash">${LABMSG.virt}</div>` : "") + body;
}
function wiring() { return `<details class="panel"><summary>esx01 の物理配線表</summary><table class="tt"><thead><tr><th>NIC</th><th>つながる先</th><th>スイッチポート</th></tr></thead><tbody>${Object.entries(ESX_UPLINK).map(([n, u]) => `<tr><td>${n}</td><td>${u.port}</td><td>トランク：VLAN ${u.allow.join(", ")}</td></tr>`).join("")}</tbody></table></details>`; }
function virtDcui() {
  const e = S.virt.esx; const res = e.tested != null ? esxMgmtResult() : null;
  return `<div class="dcui"><div class="dc-h"><span>VMware ESXi 8.0 Update 3</span><span>${esc(e.hostname)}</span></div>
  <div class="dc-b"><h4>Configure Management Network</h4>
  <fieldset><legend>Network Adapters</legend>${["vmnic0", "vmnic1", "vmnic2", "vmnic3"].map((n) => arrChk("dc-" + n, "virt.esx.nics", n, `${n}（${ESX_UPLINK[n].port}）`)).join("")}</fieldset>
  ${inp("dc-vlan", "virt.esx.vlan", "VLAN (optional)", "なし", { num: 1 })}
  <fieldset><legend>IPv4 Configuration</legend>${sel("dc-mode", "virt.esx.ipMode", [["dhcp", "Use dynamic IPv4 address (DHCP)"], ["static", "Set static IPv4 address"]], "方式")}${e.ipMode === "static" ? `<div class="grid2">${inp("dc-ip", "virt.esx.ip", "IPv4 Address", "", { ip: 1 })}${inp("dc-mask", "virt.esx.mask", "Subnet Mask", "", { ip: 1 })}${inp("dc-gw", "virt.esx.gw", "Default Gateway", "", { ip: 1 })}</div>` : ""}</fieldset>
  <fieldset><legend>DNS Configuration</legend><div class="grid2">${inp("dc-dns1", "virt.esx.dns1", "Primary DNS Server", "", { ip: 1 })}${inp("dc-dns2", "virt.esx.dns2", "Alternate DNS Server", "", { ip: 1 })}</div>${inp("dc-host", "virt.esx.hostname", "Hostname", "localhost")}</fieldset>
  <div class="row">${btn("esx-apply", "Apply changes and restart management network", { pri: true })}${btn("esx-test", "Test Management Network")}</div>
  ${res ? `<ul class="dc-test">${res.map((x) => `<li class="${x.ok ? "ok" : "ng"}"><b>${x.ok ? "OK" : "FAILED"}</b> ${esc(x.t)}${x.ok ? "" : `<small>${esc(x.why)}</small>`}</li>`).join("")}</ul>` : ""}
  </div></div>
  ${wiring()}
  <div class="panel hc"><h3>Host Client：管理 → システム → 時刻と日付</h3>${esxMgmtOk() ? `${inp("hc-ntp", "virt.esx.ntp", "NTP サーバー", "192.168.10.123", { ip: 1 })}<div class="row">${btn("esx-ntp", e.ntpOn ? "NTP サービスを再起動" : "NTP サービスを起動", { pri: !e.ntpOn })}<span class="muted">${e.ntpOn ? "ntpd：実行中" : "ntpd：停止"}</span></div>` : note("管理ネットワークのテストがすべて OK になると、ブラウザで https://192.168.99.21/ui の Host Client を開けます。", "info")}</div>`;
}
function needHC() { return esxMgmtOk() ? "" : note("Host Client（https://esx01/ui）にまだ届きません。V-1 で管理ネットワークを設定し、テストを通します。", "warn"); }
function virtNet() {
  const n = needHC(); if (n) return n;
  const v = S.virt, usedUp = v.vsw.flatMap((s) => s.uplinks);
  const u = S.ui; const allPg = v.vsw.flatMap((s) => s.pgs.map((p) => ({ ...p, vs: s.name })));
  return `<div class="hcwrap"><div class="panel"><h3>仮想スイッチ</h3><table class="tt"><thead><tr><th>名前</th><th>アップリンク</th><th>ポートグループ</th></tr></thead><tbody>${v.vsw.map((s) => `<tr><td>${s.name}</td><td>${s.uplinks.join(", ") || "なし"}</td><td>${s.pgs.map((p) => p.name).join(", ") || "—"}</td></tr>`).join("")}</tbody></table>
  <h4>標準仮想スイッチの追加</h4><div class="grid2"><label class="fld" for="vs-name"><span>名前</span><input id="vs-name" data-ui="vsName" value="${esc(u.vsName || "vSwitch1")}"></label><div><span class="lbl">アップリンク</span>${["vmnic2", "vmnic3"].map((x) => `<label class="chk" for="vs-${x}"><input type="checkbox" id="vs-${x}" data-uiarr="vsUp" value="${x}"${(u.vsUp || []).includes(x) ? " checked" : ""}${usedUp.includes(x) ? " disabled" : ""}><span>${x}${usedUp.includes(x) ? "（使用中）" : ""}</span></label>`).join("")}</div></div><div class="row">${btn("vs-add", "追加", { pri: true })}</div></div>
  <div class="panel"><h3>ポートグループ</h3><table class="tt"><thead><tr><th>名前</th><th>VLAN</th><th>仮想スイッチ</th><th></th></tr></thead><tbody>${allPg.map((p) => `<tr><td>${esc(p.name)}</td><td class="num">${p.vlan || 0}</td><td>${p.vs}</td><td>${p.vmk || ["Management Network"].includes(p.name) ? "" : btn("pg-del", "削除", { sm: 1, arg: p.name })}</td></tr>`).join("")}</tbody></table>
  <h4>ポートグループの追加</h4><div class="grid3"><label class="fld" for="pg-name"><span>名前</span><input id="pg-name" data-ui="pgName" value="${esc(u.pgName || "")}" placeholder="VM-VLAN10"></label><label class="fld" for="pg-vlan"><span>VLAN ID</span><input id="pg-vlan" data-ui="pgVlan" inputmode="numeric" value="${esc(u.pgVlan || "")}" placeholder="10"></label><label class="fld" for="pg-vs"><span>仮想スイッチ</span><select id="pg-vs" data-ui="pgVs">${v.vsw.map((s) => opt(s.name, u.pgVs || v.vsw[v.vsw.length - 1].name)).join("")}</select></label></div><div class="row">${btn("pg-add", "追加", { pri: true })}</div></div>
  ${wiring()}</div>`;
}
function virtStorage() {
  const n = needHC(); if (n) return n;
  const v = S.virt, u = S.ui, I = v.iscsi; const k1 = v.vmk.find((k) => k.name === "vmk1");
  const allPg = v.vsw.flatMap((s) => s.pgs.filter((p) => !p.vmk).map((p) => p.name));
  return `<div class="hcwrap"><div class="panel"><h3>VMkernel NIC</h3><table class="tt"><thead><tr><th>名前</th><th>ポートグループ</th><th>IP</th><th>用途</th></tr></thead><tbody>${v.vmk.map((k) => `<tr><td>${k.name}</td><td>${esc(k.pg)}</td><td>${esc(k.ip || "—")}</td><td>${k.svc.join(", ")}</td></tr>`).join("")}</tbody></table>
  ${k1 ? "" : `<h4>VMkernel NIC の追加</h4><div class="grid3"><label class="fld" for="vk-pg"><span>ポートグループ</span><select id="vk-pg" data-ui="vkPg">${opt(["", "（選ぶ）"], u.vkPg || "")}${allPg.map((p) => opt(p, u.vkPg || "")).join("")}</select></label><label class="fld" for="vk-ip"><span>IPv4 アドレス</span><input id="vk-ip" data-ui="vkIp" inputmode="decimal" value="${esc(u.vkIp || "")}" placeholder="192.168.97.21"></label><label class="fld" for="vk-mask"><span>サブネットマスク</span><input id="vk-mask" data-ui="vkMask" inputmode="decimal" value="${esc(u.vkMask || "255.255.255.0")}"></label></div><div class="row">${btn("vk-add", "作成", { pri: true })}<span class="muted">ストレージ用のポートグループ（VLAN 97）は「ネットワーク」で先に作ります</span></div>`}</div>
  <div class="panel"><h3>ストレージアダプタ</h3><div class="row"><span class="pill ${I.on ? "ok" : ""}">vmhba65 ソフトウェア iSCSI：${I.on ? "有効" : "無効"}</span>${I.on ? "" : btn("iscsi-on", "ソフトウェア iSCSI を構成（有効化）", { pri: true })}</div>
  ${I.on ? `<h4>動的ターゲット</h4><p>${I.targets.map((t) => `<span class="pill">${esc(t)}</span>`).join(" ") || '<span class="muted">なし</span>'}</p><div class="grid2"><label class="fld" for="it-addr"><span>アドレス</span><input id="it-addr" data-ui="itAddr" inputmode="decimal" value="${esc(u.itAddr || "")}" placeholder="192.168.97.10"></label><label class="fld" for="it-port"><span>ポート</span><input id="it-port" data-ui="itPort" inputmode="numeric" value="${esc(u.itPort || "3260")}"></label></div><div class="row">${btn("it-add", "ターゲットを追加")}${btn("iscsi-scan", "アダプタの再スキャン", { pri: true })}</div>
  <h4>デバイス</h4>${I.luns.length ? `<table class="tt"><tbody>${I.luns.map((l) => `<tr><td>${esc(l.label)}</td><td class="num">${gib(l.size)}</td></tr>`).join("")}</tbody></table>` : `<p class="muted">${I.scanned ? "見つかったデバイスはありません" : "まだスキャンしていません"}</p>`}` : ""}</div>
  <div class="panel"><h3>データストア</h3><table class="tt"><thead><tr><th>名前</th><th>種類</th><th>容量</th><th>デバイス</th></tr></thead><tbody>${v.ds.map((d) => `<tr><td>${esc(d.name)}</td><td>${d.type}</td><td class="num">${gib(d.size)}</td><td>${esc(d.dev)}</td></tr>`).join("")}</tbody></table>
  ${I.luns.some((l) => !v.ds.some((d) => d.dev === l.label)) ? `<h4>新しいデータストア</h4><div class="grid2"><label class="fld" for="ds-name"><span>名前</span><input id="ds-name" data-ui="dsName" value="${esc(u.dsName || "")}" placeholder="DS-GEN01"></label><label class="fld" for="ds-type"><span>ファイルシステム</span><select id="ds-type" data-ui="dsType">${["VMFS6", "VMFS5"].map((x) => opt(x, u.dsType || "VMFS6")).join("")}</select></label></div><div class="row">${btn("ds-add", "作成", { pri: true })}</div>` : ""}
  ${v.ds.filter((d) => d.name !== "datastore1").map((d) => `<h4>データストアブラウザ：${esc(d.name)}</h4><p>${d.files.map((f) => `<span class="pill">${esc(f)}</span>`).join(" ") || '<span class="muted">空</span>'}</p><div class="row">${d.files.includes("iso/Rocky-9.4-x86_64-minimal.iso") ? "" : btn("ds-upload", "Rocky-9.4-x86_64-minimal.iso をアップロード", { arg: d.name })}</div>`).join("")}</div>
  ${wiring()}</div>`;
}
function virtVms() {
  const n = needHC(); if (n) return n;
  const v = S.virt, u = S.ui; const nv = u.nv || (u.nv = { name: "", ds: "", guest: "", cpu: 1, mem: 2, disk: 16, thin: false, scsi: "LSI Logic SAS", nicType: "E1000e", pg: "VM Network", fw: "BIOS", cd: "" });
  const isos = v.ds.flatMap((d) => d.files.filter((f) => f.endsWith(".iso")).map((f) => `[${d.name}] ${f}`));
  const pgs = v.vsw.flatMap((s) => s.pgs.filter((p) => !p.vmk).map((p) => p.name));
  const f = (id, k, label, opts, num) => `<label class="fld" for="${id}"><span>${label}</span><select id="${id}" data-ui="nv.${k}"${num ? ' data-num="1"' : ""}>${opts.map((o) => opt(o, nv[k])).join("")}</select></label>`;
  const vmCards = v.vms.map((vm, i) => vmCard(vm, i)).join("");
  return `<div class="hcwrap">${vmCards}
  <details class="panel"${v.vms.length ? "" : " open"}><summary>仮想マシンの作成</summary>
  <div class="grid3"><label class="fld" for="nv-name"><span>名前</span><input id="nv-name" data-ui="nv.name" value="${esc(nv.name)}" placeholder="db01"></label>
  ${f("nv-ds", "ds", "ストレージ（データストア）", [["", "（選ぶ）"], ...v.ds.map((d) => [d.name, `${d.name}（${gib(d.size)}）`])])}
  ${f("nv-guest", "guest", "ゲスト OS のバージョン", [["", "（選ぶ）"], "Red Hat Enterprise Linux 9 (64 ビット)", "その他の Linux 5.x 以降 (64 ビット)", "Microsoft Windows Server 2022 (64 ビット)"])}
  ${f("nv-cpu", "cpu", "CPU", [1, 2, 4, 8], 1)}${f("nv-mem", "mem", "メモリ（GB）", [2, 4, 8, 16], 1)}
  <label class="fld" for="nv-disk"><span>ハードディスク（GB）</span><input id="nv-disk" data-ui="nv.disk" data-num="1" inputmode="numeric" value="${nv.disk}"></label>
  ${f("nv-thin", "thin", "ディスクのプロビジョニング", [[true, "シン プロビジョニング"], [false, "シック（Lazy Zeroed）"]])}
  ${f("nv-scsi", "scsi", "SCSI コントローラ", ["LSI Logic SAS", "VMware 準仮想化"])}
  ${f("nv-nic", "nicType", "ネットワーク アダプタ", ["E1000e", "VMXNET 3"])}${f("nv-pg", "pg", "接続先ポートグループ", pgs)}
  ${f("nv-fw", "fw", "ファームウェア（起動オプション）", ["BIOS", "EFI"])}${f("nv-cd", "cd", "CD/DVD ドライブ", [["", "なし"], ...isos])}</div>
  <div class="row">${btn("vm-create", "完了（仮想マシンを作成）", { pri: true })}</div></details></div>`;
}
function vmCard(vm, i) {
  const m = vm.mid && S.m[vm.mid]; const I = vm.inst; const base = `virt.vms.${i}.inst`;
  let con = "";
  if (vm.power === "on") {
    if (!m && vm.cd && vm.cdOn && I.stage !== "off") con = instHub(I, base, { cap: vm.disk, uefi: vm.fw === "EFI", disks: [{ id: "sda", label: `sda：VMware Virtual disk ${vm.disk} GiB` }], nic: "ens192（VMXNET3）", act: "vm-install:" + i });
    else if (!m && I.stage === "done") con = note("インストール完了。再起動してください。CD/DVD が「パワーオン時に接続」のままだと、またインストーラーが起動します。", "ok");
    else if (m && vm.cdOn && I.stage === "again") con = note("インストーラーがもう一度起動しました。CD/DVD を切断してから再起動します（続けると OS を上書きしてしまいます）。", "warn");
    else if (m) con = `<pre class="post">Rocky Linux 9.4 (Blue Onyx)\n\n${esc(m.hostname)} login: _</pre><div class="row">${btn("open-term", "ターミナルで操作する", { pri: true, arg: vm.mid })}</div>`;
    else con = note(vm.cd ? "コンソール：CD/DVD から起動できません。CD/DVD を接続します。" : "コンソール：起動できる OS がありません（Operating System not found）。CD/DVD に ISO を設定します。", "warn");
  }
  const snaps = vm.snaps.length ? `<ul class="snaps">${vm.snaps.map((s, k) => `<li><b>${esc(s.name)}</b> <span class="muted">${esc(s.at)}${s.mem ? "・メモリ含む" : ""}</span> ${btn("snap-rev", "戻す", { sm: 1, arg: i + ":" + k })}${btn("snap-del", "削除", { sm: 1, arg: i + ":" + k })}</li>`).join("")}</ul>` : `<p class="muted">スナップショットはありません</p>`;
  return `<div class="panel vm"><div class="vm-h"><b>${esc(vm.name)}</b><span class="pill ${vm.power === "on" ? "ok" : ""}">${vm.power === "on" ? "パワーオン" : "パワーオフ"}</span></div>
  <p class="muted">${vm.cpu} vCPU・${vm.mem} GB・${vm.disk} GB ${vm.thin ? "シン" : "シック"}・${esc(vm.scsi)}・${esc(vm.nicType)} → ${esc(vm.pg)}・${vm.fw}・${esc(vm.ds)}</p>
  <div class="row">${vm.power === "on" ? btn("vm-off", "パワーオフ", { arg: i }) + btn("vm-reset", "再起動", { arg: i }) : btn("vm-on", "パワーオン", { pri: true, arg: i })}${vm.cd ? `<label class="chk" for="vm-cd-${i}"><input type="checkbox" id="vm-cd-${i}" data-bind="virt.vms.${i}.cdOn"${vm.cdOn ? " checked" : ""}><span>CD/DVD を接続（${esc(vm.cd.split(" ")[1] || "")}）</span></label>` : ""}</div>
  ${con ? `<div class="console">${con}</div>` : ""}
  <h4>スナップショット</h4>${snaps}${m ? `<div class="grid2"><label class="fld" for="sn-name-${i}"><span>名前</span><input id="sn-name-${i}" data-ui="snName" value="${esc(S.ui.snName || "before-change")}"></label><label class="chk" for="sn-mem-${i}"><input type="checkbox" id="sn-mem-${i}" data-ui="snMem"${S.ui.snMem ? " checked" : ""}><span>仮想マシンのメモリを含める</span></label></div><div class="row">${btn("snap-take", "スナップショットの作成", { arg: i })}</div>` : ""}</div>`;
}

// ---------------- 構成図 ----------------
function renderMap() {
  const web = W(), db = D();
  const up = (ok) => (ok ? "up" : "down");
  const webOk = !!web && myAddrs(web).some((a) => a.ip === "192.168.10.11" && ifVlan(web, a.ifn) === 10);
  const dbOk = !!db && myAddrs(db).some((a) => a.ip === "192.168.20.31" && ifVlan(db, a.ifn) === 20);
  const node = (x, y, w, name, ip, st) => `<g class="nd ${st}"><rect x="${x}" y="${y}" width="${w}" height="44" rx="8"/><text x="${x + w / 2}" y="${y + 19}" class="dl">${name}</text><text x="${x + w / 2}" y="${y + 35}" class="ds">${ip}</text></g>`;
  const Y = [10, 104, 198, 292];
  const band = (i, vl, net, label) => `<g><rect x="0" y="${Y[i]}" width="690" height="86" rx="6" class="vl vl${vl}"/><text x="12" y="${Y[i] + 19}" class="vt">VLAN ${vl}　${net}　${label}</text><line x1="690" y1="${Y[i] + 43}" x2="712" y2="${Y[i] + 43}" class="lk"/><text x="701" y="${Y[i] + 37}" class="gw">.1</text></g>`;
  return `<div class="panel"><h3>ラボのネットワーク</h3><div class="scroll mapwrap"><svg viewBox="0 0 760 388" class="map" role="img" aria-label="ラボのネットワーク構成図">
  ${band(0, 10, "192.168.10.0/24", "業務（Web・共通サービス）")}${band(1, 20, "192.168.20.0/24", "DB")}${band(2, 97, "192.168.97.0/24", "iSCSI ストレージ")}${band(3, 99, "192.168.99.0/24", "管理（BMC・ESXi）")}
  ${node(14, 34, 120, "client-pc", ".100", "up")}${node(144, 34, 110, "dns1", ".53", "up")}${node(264, 34, 110, "ntp1", ".123", "up")}${node(470, 34, 206, "tky-web01", ".11（物理）", up(webOk))}
  ${node(470, 128, 206, "db01", ".31（VM・esx01 上）", up(dbOk))}
  ${node(14, 222, 160, "storage01", ".10（iSCSI）", "up")}${node(470, 222, 206, "esx01 vmk1", ".21", up(storageNetOk()))}
  ${node(250, 316, 206, "BMC（tky-web01）", ".11", up(bmcUp()))}${node(470, 316, 206, "esx01 vmk0", ".21", up(esxMgmtOk()))}
  <rect x="712" y="10" width="44" height="368" rx="8" class="l3"/><text x="734" y="194" class="l3t" transform="rotate(90 734 194)">L3 スイッチ（各 VLAN のゲートウェイ）</text>
  </svg></div><p class="muted">緑の枠はつながっている機器、点線はまだ設定が済んでいない機器です。dnf のリポジトリ（インターネット）へは L3 スイッチ経由で出られます。</p></div>
  <div class="panel"><h3>アドレス表</h3><table class="tt stack"><thead><tr><th>機器</th><th>IP</th><th>役割</th></tr></thead><tbody>
  ${[["tky-web01", "192.168.10.11/24（GW .1）", "Web サーバー（物理）"], ["db01", "192.168.20.31/24（GW .1）", "DB サーバー（VM）"], ["dns1 / dns2", "192.168.10.53 / .54", "DNS（lab.local）"], ["ntp1", "192.168.10.123", "NTP"], ["client-pc", "192.168.10.100", "動作確認用のクライアント"], ["storage01", "192.168.97.10:3260", "iSCSI ターゲット"], ["BMC", "192.168.99.11", "tky-web01 の遠隔管理"], ["esx01", "192.168.99.21（vmk0）／192.168.97.21（vmk1）", "仮想化ホスト"]].map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

// ---------------- ボタンの処理 ----------------
const ACT = {
  subtab(a) { const [k, t] = a.split(":"); S.ui[k] = t; LABMSG[k] = ""; },
  "phys-power"() { const p = S.phys; if (p.power) { p.power = false; p.posted = false; LABMSG.phys = "電源を切りました。"; return; } if (!p.rackU || !p.rails) return (LABMSG.phys = "先にラックへ搭載し、レールで固定します。"); if (!p.cab.psu1 && !p.cab.psu2) return (LABMSG.phys = "電源ケーブルがつながっていません。"); p.power = true; p.posted = true; LABMSG.phys = !p.cab.psu1 || !p.cab.psu2 ? "起動しました。ただし PSU が 1 本だけなので、BMC に「電源冗長性の喪失」の警告が出ています。" : "POST が完了しました。"; if (p.booted && W()) bootUp(W()); },
  "bmc-pw"() { const a = document.getElementById("bmc-pw1").value, b = document.getElementById("bmc-pw2").value; if (a.length < 8) return (LABMSG.phys = "8 文字以上にします。"); if (a !== b) return (LABMSG.phys = "2 回の入力が一致しません。"); if (a === "calvin") return (LABMSG.phys = "初期パスワードと同じです。"); S.phys.bmc.pwChanged = true; LABMSG.phys = "パスワードを変更しました。"; },
  "bmc-apply"() { const b = S.phys.bmc; const bad = ["ip", "mask", "gw", "ntp"].filter((k) => b[k] && !validIp(b[k])); LABMSG.phys = bad.length ? "IP アドレスの形式が正しくない欄があります。" : bmcUp() ? "適用しました。管理 PC から BMC に届きます。" : "適用しました。ただし管理 PC からはまだ届きません。"; },
  "bios-save"() { const b = S.phys.bios; if (b.bootMode !== "UEFI" && b.secureBoot === "有効") return (LABMSG.phys = "セキュアブートは UEFI モードでしか有効にできません。"); if (S.phys.booted && b.bootMode !== "UEFI") return (LABMSG.phys = "UEFI で入れた OS はレガシー BIOS では起動できません。UEFI に戻します。"); b.saved = true; LABMSG.phys = "保存して再起動しました。"; if (S.phys.booted && W()) bootUp(W()); },
  "raid-pick"(a) { const s = +a; const p = S.ui.raidPick || (S.ui.raidPick = []); const i = p.indexOf(s); if (i >= 0) p.splice(i, 1); else p.push(s); p.sort(); },
  "raid-create"() { const r = S.phys.raid; const pick = (S.ui.raidPick || []).slice(); const lv = S.ui.raidLv || "RAID1"; if (r.hs != null && pick.includes(+r.hs)) return (LABMSG.phys = "ホットスペアのディスクは使えません。"); const name = "VD" + [0, 1, 2, 3].find((i) => !r.vds.some((v) => v.name === "VD" + i)); r.vds.push({ name, level: lv, slots: pick, cap: vdCap(lv, pick), wb: (S.ui.raidWb || "wt") === "wb" }); pick.forEach((i) => (r.disks[i].state = "オンライン")); S.ui.raidPick = []; LABMSG.phys = `${name}（${lv}・${gib(vdCap(lv, pick))}）を作成しました。`; },
  "raid-del"(a) { const r = S.phys.raid; const v = r.vds.find((x) => x.name === a); if (!v) return; v.slots.forEach((i) => (r.disks[i].state = "未構成")); r.vds = r.vds.filter((x) => x !== v); if (r.boot === a) r.boot = null; },
  "raid-fail"() { const r = S.phys.raid; r.failed = 1; r.disks[1].state = "故障"; const vd = r.vds.find((v) => v.slots.includes(1)); if (r.hs != null && vd) { vd.repl = { ...(vd.repl || {}), 1: +r.hs }; r.disks[+r.hs].state = "オンライン（再構築済み）"; r.hs = null; r.rebuilt = true; LABMSG.phys = "ディスク 1 が故障 → ホットスペアのディスクで自動的に再構築しました。"; } else LABMSG.phys = "ディスク 1 が故障しました。VD は劣化状態です。"; },
  "raid-replace"() { const r = S.phys.raid; r.disks[1].state = r.rebuilt ? "ホットスペア" : "オンライン"; if (r.rebuilt) r.hs = 1; else { const vd = r.vds.find((v) => v.slots.includes(1)); if (vd && vd.repl) delete vd.repl[1]; } r.failed = null; LABMSG.phys = r.rebuilt ? "交換したディスクを新しいホットスペアにしました。" : "交換したディスクで再構築しました。"; },
  "iso-on"() { S.phys.bmc.iso = true; LABMSG.phys = "ISO をマウントしました。仮想メディアから起動します。"; },
  "iso-off"() { S.phys.bmc.iso = false; LABMSG.phys = "ISO をアンマウントしました。"; },
  "phys-f11"() { physBoot(true); },
  "phys-reboot"() { physBoot(false); },
  "phys-install"() { const I = S.phys.inst; if (instProblems(I, { cap: S.phys.raid.vds.find((v) => v.name === I.dest).cap, uefi: S.phys.bios.bootMode === "UEFI" }).length) return; physInstall(); S.phys.booted = false; I.stage = "done"; LABMSG.phys = "パッケージをインストールしました（" + esc(I.soft) + "）。"; },
  "open-term"(a) { S.termMid = a; S.ws = "term"; },
  "esx-apply"() { syncEsx(); S.virt.esx.tested = null; LABMSG.virt = "管理ネットワークを再起動しました。続けてテストします。"; },
  "esx-test"() { syncEsx(); S.virt.esx.tested = esxMgmtOk(); LABMSG.virt = ""; },
  "esx-ntp"() { const e = S.virt.esx; if (!validIp(e.ntp)) return (LABMSG.virt = "NTP サーバーのアドレスを入れます。"); e.ntpOn = true; LABMSG.virt = e.ntp === "192.168.10.123" ? "NTP サービスを起動しました（同期中）。" : "NTP サービスを起動しましたが、そのアドレスから時刻が返ってきません。"; if (e.ntp !== "192.168.10.123") e.ntpOn = true; },
  "vs-add"() { const u = S.ui, v = S.virt; const name = (u.vsName || "vSwitch1").trim(); if (v.vsw.some((s) => s.name === name)) return (LABMSG.virt = "同じ名前の仮想スイッチがあります。"); if (!(u.vsUp || []).length) return (LABMSG.virt = "アップリンクのない仮想スイッチは外と通信できません（今回は vmnic2・vmnic3 を選びます）。"); v.vsw.push({ name, uplinks: u.vsUp.slice(), pgs: [] }); u.vsUp = []; LABMSG.virt = `${name} を作成しました。`; },
  "pg-add"() { const u = S.ui, v = S.virt; const name = (u.pgName || "").trim(); const vl = +u.pgVlan || 0; if (!name) return (LABMSG.virt = "名前を入れます。"); if (pgFind(name)) return (LABMSG.virt = "同じ名前のポートグループがあります。"); if (vl < 0 || vl > 4095) return (LABMSG.virt = "VLAN ID は 0〜4095 です。"); const vs = v.vsw.find((s) => s.name === (u.pgVs || v.vsw[v.vsw.length - 1].name)); vs.pgs.push({ name, vlan: vl }); u.pgName = ""; u.pgVlan = ""; const ok = vs.uplinks.some((x) => ESX_UPLINK[x].allow.includes(vl)); LABMSG.virt = `${name}（VLAN ${vl}）を ${vs.name} に追加しました。` + (vl && !ok ? `ただし ${vs.name} のアップリンク先のトランクは VLAN ${vl} を通しません。` : ""); },
  "pg-del"(a) { for (const s of S.virt.vsw) s.pgs = s.pgs.filter((p) => p.name !== a); },
  "vk-add"() { const u = S.ui; if (!u.vkPg) return (LABMSG.virt = "ポートグループを選びます。"); if (!validIp(u.vkIp) || mask2pfx(u.vkMask || "255.255.255.0") < 0) return (LABMSG.virt = "IP アドレスとマスクを確認します。"); S.virt.vmk.push({ name: "vmk1", pg: u.vkPg, ip: u.vkIp, mask: u.vkMask || "255.255.255.0", svc: ["iSCSI"] }); LABMSG.virt = "vmk1 を作成しました。" + (storageNetOk() ? "" : "ただし VLAN 97 のストレージネットワークにはつながっていません。"); },
  "iscsi-on"() { S.virt.iscsi.on = true; LABMSG.virt = "ソフトウェア iSCSI アダプタ vmhba65 を有効にしました。"; },
  "it-add"() { const u = S.ui; if (!validIp(u.itAddr)) return (LABMSG.virt = "アドレスを入れます。"); const t = `${u.itAddr}:${u.itPort || 3260}`; if (!S.virt.iscsi.targets.includes(t)) S.virt.iscsi.targets.push(t); u.itAddr = ""; LABMSG.virt = "動的ターゲットを追加しました。再スキャンします。"; },
  "iscsi-scan"() { LABMSG.virt = iscsiRescan(); },
  "ds-add"() { const u = S.ui, v = S.virt; const name = (u.dsName || "").trim(); if (!name) return (LABMSG.virt = "名前を入れます。"); if (v.ds.some((d) => d.name === name)) return (LABMSG.virt = "同じ名前があります。"); const l = v.iscsi.luns.find((x) => !v.ds.some((d) => d.dev === x.label)); v.ds.push({ name, size: l.size, type: u.dsType || "VMFS6", dev: l.label, files: [] }); LABMSG.virt = `データストア ${name} を作成しました。`; },
  "ds-upload"(a) { const d = S.virt.ds.find((x) => x.name === a); d.files.push("iso/Rocky-9.4-x86_64-minimal.iso"); LABMSG.virt = "アップロードしました（約 1.8 GB）。"; },
  "vm-create"() { const nv = S.ui.nv, v = S.virt; const nm = (nv.name || "").trim(); const errs = []; if (!nm) errs.push("名前"); if (v.vms.some((x) => x.name === nm)) errs.push("同じ名前の VM があります"); if (!nv.ds) errs.push("データストア"); if (!nv.guest) errs.push("ゲスト OS"); if (!(+nv.disk > 0)) errs.push("ディスク容量"); const ds = v.ds.find((d) => d.name === nv.ds); if (ds && !nv.thin && +nv.disk > ds.size) errs.push("データストアの空きが足りません"); if (errs.length) return (LABMSG.virt = "入力を確認：" + errs.join("、")); v.vms.push(newVm({ ...clone(nv), name: nm, disk: +nv.disk, cpu: +nv.cpu, mem: +nv.mem, thin: nv.thin === true || nv.thin === "true" })); S.ui.nv = null; LABMSG.virt = `${nm} を作成しました。`; },
  "vm-on"(a) { const vm = S.virt.vms[+a]; vm.power = "on"; const m = vm.mid && S.m[vm.mid]; if (m) { if (vm.cd && vm.cdOn) { vm.inst.stage = "again"; } else { vm.inst.stage = "booted"; bootUp(m); } } else if (vm.cd && vm.cdOn) vm.inst.stage = "inst"; },
  "vm-off"(a) { const vm = S.virt.vms[+a]; vm.power = "off"; },
  "vm-reset"(a) { ACT["vm-off"](a); ACT["vm-on"](a); },
  "snap-take"(a) { const vm = S.virt.vms[+a]; const nm = (S.ui.snName || "before-change").trim() || "snapshot"; snapTake(vm, nm, !!S.ui.snMem && vm.power === "on"); LABMSG.virt = `スナップショット「${nm}」を作成しました。ターミナルで何か変更してから戻してみます。`; },
  "snap-rev"(a) { const [i, k] = a.split(":").map(Number); const vm = S.virt.vms[i]; snapRevert(vm, k); const m = S.m[vm.mid]; if (m) { S.term[vm.mid] = (S.term[vm.mid] || []).concat([{ c: "sys", t: `── スナップショット「${vm.snaps[k].name}」に戻しました ──` }]); TERMSEEN[vm.mid] = m.boot; } LABMSG.virt = vm.power === "on" ? "メモリを含むスナップショットに戻しました（電源オンのまま）。" : "スナップショットに戻しました。メモリを含まないので VM は電源オフです。パワーオンします。"; },
  "snap-del"(a) { const [i, k] = a.split(":").map(Number); const vm = S.virt.vms[i]; vm.snaps.splice(k, 1); S.track.snapDeleted = true; LABMSG.virt = "スナップショットを削除しました（差分をベースディスクに統合）。"; },
  "part-add"(a) { getP(a).parts.push({ mnt: "/tmp", size: 5 }); },
  "part-del"(a) { const [b, i] = a.split(":"); getP(b).parts.splice(+i, 1); },
};
ACT.__vmInstall = (i) => { const vm = S.virt.vms[i]; const I = vm.inst; if (instProblems(I, { cap: vm.disk, uefi: vm.fw === "EFI" }).length) return; vmInstall(vm, I); I.stage = "done"; LABMSG.virt = `${esc(vm.name)} にインストールしました。`; };
function physBoot(once) {
  const p = S.phys, I = p.inst; if (!p.power) return (LABMSG.phys = "電源が入っていません。");
  const fromMedia = (once || p.bios.firstBoot === "仮想メディア（BMC）") && p.bmc.iso;
  if (fromMedia) { if (W() && p.booted) { LABMSG.phys = "仮想メディアのインストーラーが起動しました。このまま進むと OS を上書きします。ISO をアンマウントするか、BIOS の起動順序を内蔵ディスクに戻してから再起動します。"; I.stage = "again"; return; } if (W() && I.stage === "done") { LABMSG.phys = "またインストーラーが起動しました。インストール後は ISO をアンマウントするか、起動順序を内蔵ディスクに戻します。"; return; } I.stage = "inst"; I.msg = ""; LABMSG.phys = "インストーラー（Anaconda）が起動しました。"; return; }
  if (W() && (I.stage === "done" || I.stage === "again" || p.booted)) { if (p.bios.bootMode !== "UEFI" && W().fsys["/dev/sda1"] && W().fsys["/dev/sda1"].type === "vfat") return (LABMSG.phys = "Boot device not found：UEFI で入れた OS をレガシー BIOS モードでは起動できません。"); p.booted = true; I.stage = "booted"; bootUp(W()); LABMSG.phys = "内蔵ディスク（VD0）から Rocky Linux が起動しました。"; if (!S.termMid) S.termMid = "web"; return; }
  I.msg = p.bmc.iso ? "内蔵ディスクに OS がないので起動できません。F11 のワンタイムブートで仮想メディアを選ぶか、BIOS の起動順序を変えます。" : "起動できる OS がありません。BMC の仮想メディアに ISO をマウントします。";
  LABMSG.phys = "";
}
