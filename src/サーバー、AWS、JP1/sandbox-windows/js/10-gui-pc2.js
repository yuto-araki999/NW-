// ===== クライアント PC の画面（プリンター・ネットワーク・リモート デスクトップ・ブラウザー・Windows Update・以前のバージョン） =====
const pcExtraApps = (m) => (m.sess ? [["prn", "🖨 プリンター"], ["net", "🔌 ネットワーク"], ["rdp", "🖥 リモート デスクトップ接続"], ["web", "🌐 ブラウザー"], ["wu", "🔄 Windows Update"]].map(([k, l]) => b("pcApp", l, { sm: true, arg: k })).join("") : "");
const winBox = (title, body) => `<div class="win"><div class="winh"><b>${title}</b></div><div class="winb">${body}</div></div>`;
const PC_VIEWS = {
  prn(m) {
    const L = Object.values((m.sess && m.sess.printers) || {});
    const rows = [["Microsoft Print to PDF", "ローカル", ""], ...L.map((p) => [esc(p.path) + (p.def ? " ✓ 通常使うプリンター" : ""), "ネットワーク（グループ ポリシー）", b("pcPrint", "テスト ページの印刷", { sm: true, arg: p.path })])];
    return winBox("設定 &gt; Bluetooth とデバイス &gt; プリンターとスキャナー", `${tbl(["プリンター", "種類", ""], rows)}<p class="muted">${L.length ? "" : "グループ ポリシーで配られたプリンターはまだありません（gpupdate /force かサインインし直し）。"}PC に入っているドライバー：${esc(prnOf(m).drivers.join("、"))}</p>`);
  },
  net(m) {
    const d = m.dot1x; const set = (m.gp.comp && m.gp.comp.set) || {};
    return winBox("設定 &gt; ネットワークとインターネット &gt; イーサネット", `${tbl(["項目", "いまの値"], [["IPv4 アドレス", esc(m.nic.ip || "なし")], ["DHCP サーバー", esc(m.nic.dhcpSrv || "—")], ["DNS サーバー", esc(dnsServersOf(m).join(", ") || "なし")], ["802.1X 認証（グループ ポリシー）", set.wired ? esc(set.wired) : "（設定なし）"], ["Wired AutoConfig サービス", svcUp(m, "dot3svc") ? "実行中" : "停止"], ["802.1X の結果", d ? (d.ok ? pill("認証済み", "ok") : pill("失敗", "ng")) + " " + esc(d.why) : "—"]])}
    <div class="row">${b("pcDot1x", "LAN ケーブルを差し直す（802.1X で認証し直す）", { sm: true, pri: true })}</div>
    <h5>core-sw01 から見たポートの状態</h5><pre class="evp">${esc(swSessionText(m))}</pre><p class="muted">演習では、認証に失敗してもほかのミッションに影響しないように、PC の通信は止めていません（本物では、ポートが開かず通信できません）。</p>`);
  },
  rdp(m) {
    const k = "rdp_" + m.id; const r = S.ui.rdpRes && S.ui.rdpRes.pc === m.id ? S.ui.rdpRes : null;
    return winBox("リモート デスクトップ接続", `<div class="grid2">${inF(k, "host", "コンピューター", { ph: "FS01" })}${inF(k, "user", "ユーザー名", { ph: "CORP\\ops.kato" })}${inF(k, "pw", "パスワード", { type: "password" })}</div><div class="row">${b("pcRdp", "接続", { pri: true, sm: true })}</div>${r ? nt(esc(r.msg).replace(/\n/g, "<br>"), r.ok ? "ok" : "warn") : ""}<p class="muted">ネットワーク レベル認証（NLA）では、接続の前に資格情報を確かめます。</p>`);
  },
  web(m) {
    const url = fv("web_" + m.id, "url", "https://intra.corp.example.com"); const r = S.ui.webRes && S.ui.webRes.pc === m.id ? S.ui.webRes.r : null;
    let page = `<p class="muted">アドレスを入れて「移動」を押します。</p>`;
    if (r) {
      if (r.ok) page = `<div class="webok"><p>${r.proto === "https" ? "🔒 接続は保護されています" : "⚠ 保護されていない通信（HTTP）"}</p>${r.cert ? `<p class="muted">証明書：発行先 ${esc(r.cert.subj)}・発行者 ${esc(r.cert.issuer.split(",")[0])}・有効期限 ${fmtT(r.cert.na, { sec: false })}・SAN ${esc(r.cert.dns.join(", "))}</p>` : ""}<div class="iis"><b>Internet Information Services</b><p>IIS Windows Server（${esc(r.srv.name)}）</p></div></div>`;
      else page = { dns: `<h4>このサイトにアクセスできません</h4><p>${esc(r.host)} のサーバーの IP アドレスが見つかりませんでした。</p><p class="muted">DNS_PROBE_FINISHED_NXDOMAIN</p>`, conn: `<h4>このサイトにアクセスできません</h4><p>${esc(r.host)} で接続が拒否されました。</p><p class="muted">ERR_CONNECTION_REFUSED</p>`, untrusted: `<h4>⚠ 接続がプライバシーで保護されていません</h4><p>${esc(r.host)} の証明書の発行元を信頼できません。</p><p class="muted">NET::ERR_CERT_AUTHORITY_INVALID</p>`, name: `<h4>⚠ 接続がプライバシーで保護されていません</h4><p>証明書の名前（${esc(r.cert ? r.cert.dns.join(", ") : "")}）が ${esc(r.host)} と一致しません。</p><p class="muted">NET::ERR_CERT_COMMON_NAME_INVALID</p>`, bad: `<p>アドレスの形式が正しくありません。</p>` }[r.kind];
    }
    return winBox("ブラウザー", `<div class="addr">${inF("web_" + m.id, "url", "アドレス", { def: url })}${b("pcWeb", "移動", { sm: true })}</div><div class="webpg">${page}</div>`);
  },
  wu(m) {
    const r = S.ui.wuRes && S.ui.wuRes.pc === m.id ? S.ui.wuRes.r : null; const set = (m.gp.comp && m.gp.comp.set) || {};
    let body = `<p>${set.wuServer ? `組織の更新サーバー（${esc(set.wuServer)}）を使っています。${set.auOpt ? "自動更新：" + esc(set.auOpt) : ""}` : "（組織の更新サーバーの設定はまだありません）"}</p>`;
    if (r && !r.ok) body += nt(esc(r.msg).replace(/\n/g, "<br>"), "warn");
    if (r && r.ok) body += r.list.length ? tbl(["更新プログラム", "状態"], r.list.map((u) => [`${esc(u.title)} <small class="muted">(${u.kb})</small>`, u.st === "installed" ? pill("インストール済み", "ok") : u.st === "reboot" ? pill("再起動が必要", "ng") : pill("ダウンロード可能", "")])) : nt("最新の状態です（承認された更新プログラムはありません）。", "ok");
    const reboot = r && r.ok && r.list.some((u) => u.st === "reboot");
    return winBox("設定 &gt; Windows Update", `${body}<div class="row">${b("pcWu", "更新プログラムのチェック", { sm: true })}${r && r.ok && r.list.some((u) => u.st === "needed") ? b("pcWuInst", "ダウンロードしてインストール", { sm: true, pri: true }) : ""}${reboot ? b("pcRestart", "今すぐ再起動", { sm: true, pri: true }) : ""}</div>`);
  },
};
// エクスプローラーの共有フォルダーの画面に足すボタンと「以前のバージョン」
function explorerExtra(m, p) {
  if (!p.startsWith("\\\\")) return "";
  let h = `<div class="row">${b("pcSaveVideo", "🎬 動画ファイル（.mp4）を保存", { sm: true })}${b("pcPrev", "🕘 以前のバージョン", { sm: true })}</div>`;
  if (S.ui.pcPrev === p) {
    const pv = prevVersions(m, p);
    if (!pv.ok) h += nt(esc(pv.msg), "warn");
    else if (!pv.copies.length) h += nt("以前のバージョンはありません（サーバーでシャドウ コピーが有効になっていないか、まだ取られていません）。", "warn");
    else {
      const cur = new Set(listDir(pv.srv, pv.path).map(nk));
      h += `<div class="card"><h4>以前のバージョン（${esc(p)}）</h4>${pv.copies.slice(0, 6).map((c) => { const L = Object.keys(c.files).filter((k) => nk(parentPath(k)) === nk(pv.path) && c.files[k].t === "f"); return `<h5>${fmtT(c.t, { sec: false })}（${esc(c.why)}）</h5>${tbl(["名前", "いま", ""], L.map((k) => { const nm = k.slice(k.lastIndexOf("\\") + 1); const now = cur.has(nk(k)); return [esc(nm), now ? "ある" : pill("いまはない", "ng"), b("pcRestore", now ? "この時点に戻す" : "復元", { sm: true, arg: `${c.n}|${nm}` })]; }), { empty: "このフォルダーにファイルはありませんでした。" })}`; }).join("")}</div>`;
    }
  }
  return h;
}
Object.assign(CA_PC, {
  pcPrint(path) { const m = pcM(); const r = printTest(m, path); S.ui.pcMsg = { pc: m.id, title: "印刷", text: r.msg, ng: !r.ok }; return ""; },
  pcDot1x() { const m = pcM(); const r = dot1xAuth(m); return r.ok ? "802.1X で認証されました" : "802.1X の認証に失敗しました（理由は画面の表を見ます）"; },
  pcRdp() { const m = pcM(); const f = F("rdp_" + m.id); const r = rdpConnect(m, f.host || "", f.user || "", f.pw || ""); S.ui.rdpRes = { pc: m.id, ok: r.ok, msg: r.msg }; F("rdp_" + m.id).pw = ""; return ""; },
  pcWeb() { const m = pcM(); S.ui.webRes = { pc: m.id, r: webFetch(m, fv("web_" + m.id, "url", "https://intra.corp.example.com")) }; return ""; },
  pcWu() { const m = pcM(); S.ui.wuRes = { pc: m.id, r: wuCheck(m, false) }; return ""; },
  pcWuInst() { const m = pcM(); const r = wuCheck(m, true); S.ui.wuRes = { pc: m.id, r: r.ok ? wuCheck(m, false) : r }; return r.ok ? `${r.installed} 件をインストールしました。再起動すると完了します` : ""; },
  pcPrev() { const p = S.ui.pcPath; S.ui.pcPrev = S.ui.pcPrev === p ? "" : p; if (S.ui.pcPrev) S.track.pvOpen = S.clock; return ""; },
  pcRestore(a) { const m = pcM(); const [n, nm] = a.split("|"); vssRestore(m, S.ui.pcPath, n, nm); return `${nm} を戻しました`; },
  pcSaveVideo() {
    const m = pcM(); const p = S.ui.pcPath; const r = pcAccess(m, p, true);
    if (!r.ok) { S.ui.pcMsg = { pc: m.id, title: "ファイルの保存", text: r.msg, ng: true }; return ""; }
    const nm = "会議の録画.mp4"; const chk = fsrmCheck(r.srv, r.path, nm, sessName(m), 2 * 1024 ** 3);
    if (chk) { S.ui.pcMsg = { pc: m.id, title: "ファイルの保存", text: `${nm} を保存できませんでした。\n\n${chk.msg}`, ng: true }; return ""; }
    r.srv.fs[`${r.path}${r.path.endsWith("\\") ? "" : "\\"}${nm}`] = { t: "f", c: "", sz: 2 * 1024 ** 3, mt: S.clock, owner: sessName(m) }; return `${nm}（2 GB）を保存しました`;
  },
});
