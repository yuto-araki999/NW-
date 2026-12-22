// ===== グループ ポリシー（設定の一覧・適用の順番・結果）と、PC 側の処理（サインイン・共有・LAPS） =====
const GGRP = {
  pw: "コンピューターの構成 > ポリシー > Windows の設定 > セキュリティの設定 > アカウント ポリシー > パスワードのポリシー",
  lock: "コンピューターの構成 > ポリシー > Windows の設定 > セキュリティの設定 > アカウント ポリシー > アカウント ロックアウトのポリシー",
  secopt: "コンピューターの構成 > ポリシー > Windows の設定 > セキュリティの設定 > ローカル ポリシー > セキュリティ オプション",
  fw: "コンピューターの構成 > ポリシー > Windows の設定 > セキュリティの設定 > セキュリティが強化された Windows Defender ファイアウォール",
  usb: "コンピューターの構成 > ポリシー > 管理用テンプレート > システム > リムーバブル記憶域へのアクセス",
  gp: "コンピューターの構成 > ポリシー > 管理用テンプレート > システム > グループ ポリシー",
  laps: "コンピューターの構成 > ポリシー > 管理用テンプレート > システム > LAPS",
  wu: "コンピューターの構成 > ポリシー > 管理用テンプレート > Windows コンポーネント > Windows Update",
  pki: "コンピューターの構成 > ポリシー > Windows の設定 > セキュリティの設定 > 公開キーのポリシー",
  rds: "コンピューターの構成 > ポリシー > 管理用テンプレート > Windows コンポーネント > リモート デスクトップ サービス > リモート デスクトップ セッション ホスト",
  lusr: "コンピューターの構成 > 基本設定 > コントロール パネルの設定 > ローカル ユーザーとグループ",
  wired: "コンピューターの構成 > ポリシー > Windows の設定 > セキュリティの設定 > 有線ネットワーク (IEEE 802.3) ポリシー",
  cpl: "ユーザーの構成 > ポリシー > 管理用テンプレート > コントロール パネル",
  ss: "ユーザーの構成 > ポリシー > 管理用テンプレート > コントロール パネル > 個人用設定",
  desk: "ユーザーの構成 > ポリシー > 管理用テンプレート > デスクトップ > デスクトップ",
};
const GSET = {
  pwHistory: { s: "c", g: "pw", n: "パスワードの履歴を記録する", t: "num", u: "個", acct: 1 },
  pwMaxAge: { s: "c", g: "pw", n: "パスワードの有効期間", t: "num", u: "日", acct: 1 },
  pwMinAge: { s: "c", g: "pw", n: "パスワードの変更禁止期間", t: "num", u: "日", acct: 1 },
  pwMinLen: { s: "c", g: "pw", n: "パスワードの長さ", t: "num", u: "文字", acct: 1 },
  pwComplex: { s: "c", g: "pw", n: "複雑さの要件を満たす必要があるパスワード", t: "bool", acct: 1 },
  lockThr: { s: "c", g: "lock", n: "アカウント ロックアウトのしきい値", t: "num", u: "回", acct: 1 },
  lockDur: { s: "c", g: "lock", n: "ロックアウト期間", t: "num", u: "分", acct: 1 },
  lockReset: { s: "c", g: "lock", n: "ロックアウト カウンターのリセット", t: "num", u: "分", acct: 1 },
  noLastUser: { s: "c", g: "secopt", n: "対話型ログオン: 最後にサインインしたユーザーを表示しない", t: "bool" },
  fwDomain: { s: "c", g: "fw", n: "ドメイン プロファイル: ファイアウォールの状態", t: "sel", o: ["有効", "無効"] },
  usbDeny: { s: "c", g: "usb", n: "すべてのリムーバブル記憶域クラス: すべてのアクセスを拒否", t: "bool" },
  loopback: { s: "c", g: "gp", n: "ユーザー グループ ポリシーのループバック処理モードを構成する", t: "sel", o: ["マージ", "置換"] },
  lapsDir: { s: "c", g: "laps", n: "パスワードのバックアップ ディレクトリを構成する", t: "sel", o: ["Active Directory", "Microsoft Entra ID", "無効"] },
  lapsAcct: { s: "c", g: "laps", n: "管理する管理者アカウントの名前", t: "text" },
  lapsLen: { s: "c", g: "laps", n: "パスワードの設定: 長さ", t: "num", u: "文字" },
  lapsAge: { s: "c", g: "laps", n: "パスワードの設定: 有効期間", t: "num", u: "日" },
  wuServer: { s: "c", g: "wu", n: "イントラネットの Microsoft 更新サービスの場所を指定する（WSUS の URL）", t: "text" },
  auOpt: { s: "c", g: "wu", n: "自動更新を構成する", t: "sel", o: ["2 - ダウンロードとインストールを通知", "3 - 自動ダウンロードしてインストールを通知", "4 - 自動ダウンロードしてインストール日時を指定"] },
  autoEnroll: { s: "c", g: "pki", n: "証明書サービス クライアント - 自動登録（期限切れの証明書の書き換え・テンプレートを使う証明書の更新）", t: "bool" },
  rdpAllow: { s: "c", g: "rds", n: "リモート デスクトップ サービスを使ったユーザーによるリモート接続を許可する", t: "bool" },
  rdpNla: { s: "c", g: "rds", n: "ネットワーク レベル認証を使用したリモート接続にユーザー認証を必要とする", t: "bool" },
  rdpUsers: { s: "c", g: "lusr", n: "ローカル グループ Remote Desktop Users に追加するドメインのグループ（更新）", t: "text" },
  wired: { s: "c", g: "wired", n: "有線 LAN の 802.1X 認証（ネットワークの認証方法）", t: "sel", o: ["スマート カードまたはその他の証明書（EAP-TLS）", "保護された EAP（PEAP-MSCHAP v2）"] },
  noCpl: { s: "u", g: "cpl", n: "コントロール パネルと PC 設定へのアクセスを禁止する", t: "bool" },
  ssOn: { s: "u", g: "ss", n: "スクリーン セーバーを有効にする", t: "bool" },
  ssSecure: { s: "u", g: "ss", n: "パスワードでスクリーン セーバーを保護する", t: "bool" },
  ssTimeout: { s: "u", g: "ss", n: "スクリーン セーバーのタイムアウト", t: "num", u: "秒" },
  wallpaper: { s: "u", g: "desk", n: "デスクトップの壁紙", t: "text" },
};
const DRV_GRP = "ユーザーの構成 > 基本設定 > Windows の設定 > ドライブ マップ";
const PRN_GRP = "ユーザーの構成 > 基本設定 > コントロール パネルの設定 > プリンター";
// Set-GPRegistryValue で書いたときに、上の設定として扱うレジストリ値
const REGMAP = [
  { k: "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\Explorer", v: "NoControlPanel", set: "noCpl", conv: (x) => +x === 1 },
  { k: "HKCU\\Software\\Policies\\Microsoft\\Windows\\Control Panel\\Desktop", v: "ScreenSaveActive", set: "ssOn", conv: (x) => String(x) === "1" },
  { k: "HKCU\\Software\\Policies\\Microsoft\\Windows\\Control Panel\\Desktop", v: "ScreenSaverIsSecure", set: "ssSecure", conv: (x) => String(x) === "1" },
  { k: "HKCU\\Software\\Policies\\Microsoft\\Windows\\Control Panel\\Desktop", v: "ScreenSaveTimeOut", set: "ssTimeout", conv: (x) => +x },
  { k: "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\System", v: "Wallpaper", set: "wallpaper", conv: (x) => String(x) },
  { k: "HKLM\\Software\\Policies\\Microsoft\\Windows\\RemovableStorageDevices", v: "Deny_All", set: "usbDeny", conv: (x) => +x === 1 },
  { k: "HKLM\\Software\\Policies\\Microsoft\\Windows\\System", v: "UserPolicyMode", set: "loopback", conv: (x) => (+x === 2 ? "置換" : +x === 1 ? "マージ" : null) },
  { k: "HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\System", v: "DontDisplayLastUserName", set: "noLastUser", conv: (x) => +x === 1 },
  { k: "HKLM\\Software\\Policies\\Microsoft\\Windows\\WindowsUpdate", v: "WUServer", set: "wuServer", conv: (x) => String(x) },
  { k: "HKLM\\Software\\Policies\\Microsoft\\Windows\\WindowsUpdate\\AU", v: "AUOptions", set: "auOpt", conv: (x) => GSET.auOpt.o.find((o) => o.startsWith(String(+x) + " ")) || null },
  { k: "HKLM\\Software\\Policies\\Microsoft\\Windows NT\\Terminal Services", v: "fDenyTSConnections", set: "rdpAllow", conv: (x) => +x === 0 },
  { k: "HKLM\\Software\\Policies\\Microsoft\\Windows NT\\Terminal Services", v: "UserAuthentication", set: "rdpNla", conv: (x) => +x === 1 },
];
const regNorm = (k) => nk(String(k).replace(/^HKEY_LOCAL_MACHINE/i, "HKLM").replace(/^HKEY_CURRENT_USER/i, "HKCU").replace(/^(HKLM|HKCU):/i, "$1").replace(/\\+$/, ""));
const DDP_ID = "31B2F340-016D-11D2-945F-00C04FB984F9", DDCP_ID = "6AC1786C-016F-11D2-945F-00C04FB984F9";
const LVL_READ = ["GpoRead", "GpoApply", "GpoEdit", "GpoEditDeleteModifySecurity"];

function mkGpo(name, x = {}) {
  const id = x.id || guidStr().toUpperCase();
  const g = {
    id, name, status: "AllSettingsEnabled", set: {}, drives: [], printers: [], reg: [], comment: "", created: S.clock, changed: S.clock, ver: { c: 0, u: 0 },
    perms: [{ who: "NT AUTHORITY\\Authenticated Users", lvl: "GpoApply" }, { who: "CORP\\Domain Admins", lvl: "GpoEditDeleteModifySecurity" }, { who: "CORP\\Enterprise Admins", lvl: "GpoEditDeleteModifySecurity" }, { who: "NT AUTHORITY\\SYSTEM", lvl: "GpoEditDeleteModifySecurity" }, { who: "NT AUTHORITY\\ENTERPRISE DOMAIN CONTROLLERS", lvl: "GpoRead" }],
    ...x,
  };
  S.ad.gpos[id] = g; return g;
}
function gpoInitDefaults() {
  const ddp = mkGpo("Default Domain Policy", { id: DDP_ID, sys: true });
  Object.assign(ddp.set, { pwHistory: 24, pwMaxAge: 42, pwMinAge: 1, pwMinLen: 7, pwComplex: true, lockThr: 0 }); ddp.ver.c = 3;
  const dc = mkGpo("Default Domain Controllers Policy", { id: DDCP_ID, sys: true }); dc.set._dcRights = true; dc.ver.c = 1;
  gpLink(LAB.ddn, ddp.id); gpLink(`OU=Domain Controllers,${LAB.ddn}`, dc.id);
}
const gpoAll = () => Object.values(S.ad.gpos);
const gpoByName = (n) => gpoAll().find((g) => nk(g.name) === nk(n) || nk(g.id) === nk(String(n).replace(/[{}]/g, ""))) || null;
const linksAt = (dn) => (S.ad.links[dnKey(dn)] = S.ad.links[dnKey(dn)] || []);
function gpLink(dn, id, o = {}) { const L = linksAt(dn); if (L.some((l) => l.gpo === id)) return false; const e = { gpo: id, en: o.en ?? true, enf: !!o.enf }; if (o.order && o.order <= L.length) L.splice(o.order - 1, 0, e); else L.push(e); return e; }
const touch = (g, side) => { g.changed = S.clock; g.ver[side === "u" ? "u" : "c"]++; };
function gpoSetVal(g, key, val) { const d = GSET[key]; if (!d) bad("設定が見つかりません: " + key); if (val === "" || val === undefined || val === null) delete g.set[key]; else g.set[key] = d.t === "num" ? +val : d.t === "bool" ? val === true || val === "true" || val === "有効" : String(val); touch(g, d.s); }
const hasSide = (g, side) => Object.keys(g.set).some((k) => (k === "_dcRights" ? side === "c" : GSET[k] && GSET[k].s === side)) || (side === "u" && (g.drives.length > 0 || (g.printers || []).length > 0)) || g.reg.some((r) => (side === "u" ? /^hkcu/i : /^hklm/i).test(r.key));
const canRead = (g, tok) => g.perms.some((p) => tok.has(pKey(p.who)) && LVL_READ.includes(p.lvl));
const canApply = (g, tok) => g.perms.some((p) => tok.has(pKey(p.who)) && p.lvl === "GpoApply");
const sideOn = (g, side) => !(g.status === "AllSettingsDisabled" || (side === "c" && g.status === "ComputerSettingsDisabled") || (side === "u" && g.status === "UserSettingsDisabled"));

// ---- どの GPO が、どの順番で処理されるか（LSDOU・継承のブロック・強制） ----
function gpoChain(dn, self) {
  const parts = dn.split(","); const out = [];
  for (let i = parts.length - 1; i >= (self ? 0 : 1); i--) {
    const d = parts.slice(i).join(",");
    if (dnKey(d) === dnKey(LAB.ddn)) out.push(LAB.ddn);
    else if (/^OU=/i.test(parts[i].trim()) && out.length) out.push(d);
    else if (/^(CN|DC)=/i.test(parts[i].trim()) && out.length && i !== 0) return out.slice(0, 1);
  }
  return out;
}
function gpoList(dn, self) {
  const chain = gpoChain(dn, self); let blk = 0;
  chain.forEach((c, i) => { if (i > 0 && S.ad.blocked[dnKey(c)]) blk = i; });
  const normal = [], enforced = [];
  chain.forEach((c, i) => {
    const L = linksAt(c).map((l, k) => ({ ...l, order: k + 1, som: c, lvl: i })).filter((l) => l.en).reverse();
    for (const l of L) { if (l.enf) enforced.push(l); else if (i >= blk) normal.push(l); }
  });
  enforced.sort((a, b) => b.lvl - a.lvl);
  return [...normal, ...enforced];
}
// 優先順位の高い順（GPMC の「グループ ポリシーの継承」タブと同じ並び）
const inheritList = (dn) => gpoList(dn, true).reverse().map((l, i) => ({ prec: i + 1, ...l, g: S.ad.gpos[l.gpo] })).filter((x) => x.g);
function filterWhy(g, side, tok, ctok) {
  if (side === "u" && ctok && !canRead(g, ctok)) return "拒否 (不明な理由)";
  if (!(canRead(g, tok) && canApply(g, tok))) return "拒否 (セキュリティ)";
  if (!sideOn(g, side)) return "無効 (GPO)";
  if (!hasSide(g, side)) return "未適用 (空)";
  return "";
}
function procLinks(entries, side, tok, ctok) {
  const res = { applied: [], filtered: [], set: {}, drives: {}, reg: [], printers: {} };
  for (const l of entries) {
    const g = S.ad.gpos[l.gpo]; if (!g) continue;
    const why = filterWhy(g, side, tok, ctok);
    if (why) { res.filtered.push({ id: g.id, name: g.name, why }); continue; }
    res.applied.push({ id: g.id, name: g.name, som: l.som });
    for (const [k, v] of Object.entries(g.set)) if (k !== "_dcRights" && GSET[k].s === side) res.set[k] = v;
    if (side === "u") for (const d of g.drives) {
      if (d.ilt && !tok.has(pKey(d.ilt))) continue;
      if (d.act === "削除") delete res.drives[d.letter]; else res.drives[d.letter] = { path: d.path, label: d.label || "" };
    }
    if (side === "u") for (const p of g.printers || []) { if (p.ilt && !tok.has(pKey(p.ilt))) continue; if (p.act === "削除") delete res.printers[nk(p.path)]; else res.printers[nk(p.path)] = { path: p.path, def: !!p.def }; }
    for (const r of g.reg) if ((side === "u" ? /^hkcu/i : /^hklm/i).test(r.key)) res.reg.push(r);
  }
  res.applied.reverse();
  return res;
}
function compRsop(m) { const c = compObj(m); if (!c) return null; return procLinks(gpoList(c.dn), "c", new Set(m.ctok || tokenOf(c))); }
function userRsop(m, u, tokArr) {
  const c = compObj(m); const tok = new Set(tokArr || tokenOf(u)); const ctok = new Set(m.ctok || (c ? tokenOf(c) : []));
  const loop = m.gp.comp && m.gp.comp.set.loopback;
  let e = gpoList(u.dn);
  if (c && loop === "置換") e = gpoList(c.dn); else if (c && loop === "マージ") e = [...e, ...gpoList(c.dn)];
  const r = procLinks(e, "u", tok, ctok); r.loop = loop || ""; return r;
}
// グループ ポリシーを受け取れる状態か
function gpReady(m) {
  if (!m.dom) return { ok: false, msg: "このコンピューターはドメインに参加していません。" };
  const c = compObj(m);
  if (!c || c.pwVer !== m.machPw) return { ok: false, code: 1055, msg: "グループ ポリシーの処理に失敗しました。このコンピューターとドメインの信頼関係（セキュア チャネル）が壊れているため、ドメイン コントローラーで認証できませんでした。" };
  const l = locateDc(m);
  if (!l.ok) return { ok: false, code: l.why === "dns" || l.why === "nodc" ? 1129 : 1129, msg: l.why === "net" ? "ドメイン コントローラーへのネットワーク接続がないため、グループ ポリシーの処理に失敗しました。" : "グループ ポリシーの処理に失敗しました。DNS でドメイン コントローラーを見つけられませんでした（このコンピューターの DNS サーバーの設定を確認してください）。" };
  if (!tcp(m, l.dc.nic.ip, 445).ok) return { ok: false, code: 1058, msg: "グループ ポリシーの処理に失敗しました。ドメイン コントローラーの SYSVOL を読み取れませんでした。" };
  return { ok: true, dc: l.dc };
}
function applyComp(m, why) {
  if (!m.dom || !m.power) return false;
  m.gp.next = nextGp(m);
  const r = gpReady(m);
  if (!r.ok) { m.gp.err = r.msg; logEv(m, "System", r.code || 1129, "エラー", "Microsoft-Windows-GroupPolicy", r.msg); return false; }
  const res = compRsop(m);
  m.gp.comp = { t: S.clock, dc: r.dc.id, why, applied: res.applied, filtered: res.filtered, set: res.set }; m.gp.err = "";
  m.usb = res.set.usbDeny === true;
  logEv(m, "System", 1502, "情報", "Microsoft-Windows-GroupPolicy", `コンピューターのグループ ポリシー設定が正常に処理されました。前回のグループ ポリシーの処理以降、${res.applied.length} 個の GPO が適用されています。`);
  lapsProcess(m); compHook(m);
  return true;
}
function applyUser(m, why) {
  const s = m.sess; if (!s || s.local) return true;
  const r = gpReady(m);
  if (!r.ok) { s.gpErr = r.msg; return false; }
  const u = S.ad.objs[s.guid]; if (!u) return false;
  const res = userRsop(m, u, s.tok);
  s.gp = { t: S.clock, dc: r.dc.id, why, applied: res.applied, filtered: res.filtered, set: res.set, loop: res.loop }; s.gpErr = "";
  s.drives = res.drives; s.printers = res.printers;
  return true;
}
function gpUpdate(m) {
  let o = "ポリシーを更新しています...\n\n";
  if (!m.dom) return o + "コンピューター ポリシーの更新が正常に完了しました。\nユーザー ポリシーの更新が正常に完了しました。\n";
  const c = applyComp(m, "gpupdate");
  o += c ? "コンピューター ポリシーの更新が正常に完了しました。\n" : `コンピューター ポリシーを正常に更新できませんでした。次のエラーが発生しました:\n\n${m.gp.err}\n\n`;
  if (m.sess && m.sess.local) return o + "ユーザー ポリシーの更新が正常に完了しました。\n";
  const u = applyUser(m, "gpupdate");
  o += u ? "ユーザー ポリシーの更新が正常に完了しました。\n" : `ユーザー ポリシーを正常に更新できませんでした。次のエラーが発生しました:\n\n${(m.sess && m.sess.gpErr) || m.gp.err}\n`;
  if (!c || !u) o += "\nエラーの原因については、イベント ログを確認するか、コマンド ラインで GPRESULT /H GPReport.html を実行して、グループ ポリシーの結果に関する情報にアクセスしてください。\n";
  return o;
}

// ---- ドメインのパスワードとロックアウト（ドメインにリンクした GPO だけが効く） ----
function acctPol() {
  const out = { pwHistory: 0, pwMaxAge: 42, pwMinAge: 0, pwMinLen: 0, pwComplex: false, lockThr: 0, lockDur: 30, lockReset: 30 };
  if (!S.ad) return out;
  for (const l of gpoList(LAB.ddn, true)) { const g = S.ad.gpos[l.gpo]; if (!g || !sideOn(g, "c")) continue; for (const k of Object.keys(out)) if (g.set[k] != null) out[k] = g.set[k]; }
  return out;
}
function pwProblem(pw, sam, u) {
  const p = acctPol(); pw = String(pw || "");
  if (pw.length < p.pwMinLen) return true;
  if (p.pwComplex) {
    const kinds = [/[A-Z]/, /[a-z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
    if (kinds < 3 || (sam && sam.length > 2 && nk(pw).includes(nk(sam)))) return true;
  }
  if (u && p.pwHistory && (u.pwHist || []).slice(-p.pwHistory).includes(pw)) return true;
  return false;
}
const PW_POLICY_MSG = "パスワードがパスワード ポリシーの要件を満たしていません。パスワードの長さ、複雑さ、および履歴の要件を確認してください。";
function setUserPw(u, pw, mustChange) { u.pwHist = [...(u.pwHist || []), u.pw].filter(Boolean).slice(-24); u.pw = pw; u.pwT = S.clock; if (mustChange !== undefined) u.mustChange = !!mustChange; }
function badLogon(u, m) {
  const p = acctPol();
  if (u.badT && p.lockReset && S.clock - u.badT > p.lockReset * 60e3) u.badPw = 0;
  u.badPw++; u.badT = S.clock;
  if (p.lockThr > 0 && u.badPw >= p.lockThr && !u.locked) {
    u.locked = true; u.lockT = S.clock;
    const pdc = M(S.ad.fsmo.pdc);
    logEv(pdc, "Security", 4740, "情報", "Microsoft-Windows-Security-Auditing", `ユーザー アカウントがロックアウトされました。\n\nサブジェクト:\n\tセキュリティ ID:\t\tSYSTEM\n\tアカウント名:\t\t${pdc.name}$\n\tアカウント ドメイン:\t\t${LAB.nb}\n\nロックアウトされたアカウント:\n\tセキュリティ ID:\t\t${LAB.nb}\\${u.sam}\n\tアカウント名:\t\t${u.sam}\n\n追加情報:\n\t呼び出し元コンピューター名:\t${m.name}`);
  }
}

// ---- PC へのサインイン ----
function parseLogon(m, txt) {
  const t = String(txt || "").trim();
  if (/^\.\\/.test(t)) return { local: true, sam: t.slice(2) };
  if (t.includes("\\")) { const [d, u] = t.split("\\"); if (nk(d) === nk(m.name) || d === ".") return { local: true, sam: u }; if (["corp", "corp.example.com"].includes(nk(d))) return { local: false, sam: u }; return { local: false, sam: u, wrongDom: d }; }
  if (t.includes("@")) { const [u, d] = t.split("@"); if (nk(d) === LAB.domain) return { local: false, sam: u }; if (S.ad && (S.ad.upnSfx || []).some((x) => nk(x) === nk(d))) return { local: false, sam: t }; return { local: false, sam: u, wrongDom: d }; }
  return m.dom ? { local: false, sam: t } : { local: true, sam: t };
}
const userByUpnOrSam = (s) => adObjs().find((o) => o.cls === "user" && (nk(o.sam) === nk(s) || nk(o.upn || "") === nk(s))) || null;
const MSG_BADPW = "ユーザー名またはパスワードが正しくありません。";
function signIn(m, txt, pw, newPw) {
  if (!m.power) return { ok: false, msg: "電源が入っていません。" };
  if (m.sess) return { ok: false, msg: "ほかのユーザーがサインインしています。先にサインアウトしてください。" };
  const p = parseLogon(m, txt); if (!p.sam) return { ok: false, msg: MSG_BADPW };
  if (p.local) {
    const k = Object.keys(m.users).find((x) => nk(x) === nk(p.sam)); const u = k && m.users[k];
    if (!u || !u.en || u.pw !== pw) return { ok: false, msg: MSG_BADPW };
    m.sess = { user: k, local: true, admin: !!u.admin, t: S.clock }; m.cwd = `C:\\Users\\${k}`; m.fs[m.cwd] = m.fs[m.cwd] || { t: "d" };
    return { ok: true };
  }
  if (!m.dom || p.wrongDom) return { ok: false, msg: MSG_BADPW };
  const c = compObj(m);
  if (!c || c.pwVer !== m.machPw) return { ok: false, msg: "このワークステーションとプライマリ ドメインとの信頼関係に失敗しました。", trust: true };
  const loc = locateDc(m);
  if (!loc.ok) {
    const cc = m.cache[nk(p.sam)];
    if (cc && cc.pw === pw) { m.sess = { user: cc.sam, guid: cc.guid, local: false, admin: cc.tok.includes("administrators"), tok: cc.tok, t: S.clock, drives: {}, gp: null, cached: true }; m.cwd = `C:\\Users\\${cc.sam}`; applyUser(m, "logon"); return { ok: true, cached: true }; }
    return { ok: false, msg: "現在、ログオン要求を処理できるログオン サーバーはありません。" };
  }
  const u = userByUpnOrSam(p.sam);
  if (!u) return { ok: false, msg: MSG_BADPW };
  const pol = acctPol();
  if (u.locked && pol.lockDur > 0 && S.clock - u.lockT >= pol.lockDur * 60e3) { u.locked = false; u.badPw = 0; }
  if (u.locked) return { ok: false, msg: "参照されたアカウントは現在ロックアウトされているため、ログオンできない可能性があります。", locked: true };
  if (u.pw !== pw) { badLogon(u, m); return { ok: false, msg: MSG_BADPW }; }
  if (!u.enabled) return { ok: false, msg: "お使いのアカウントは無効になっています。システム管理者に問い合わせてください。" };
  if (u.mustChange) {
    if (newPw === undefined) return { ok: false, change: true, msg: "サインインする前にユーザーのパスワードを変更する必要があります。" };
    if (pwProblem(newPw, u.sam, u)) return { ok: false, change: true, msg: "新しいパスワードが、ドメインのパスワードの長さ、複雑さ、または履歴の要件を満たしていません。" };
    setUserPw(u, newPw, false);
  }
  u.badPw = 0; u.lastLogon = S.clock;
  const tok = [...tokenOf(u)];
  m.sess = { user: u.sam, guid: u.guid, local: false, admin: tok.includes("administrators"), tok, t: S.clock, drives: {}, gp: null };
  m.cache[nk(u.sam)] = { sam: u.sam, guid: u.guid, pw: u.pw, tok };
  if (String(txt).includes("@")) S.track.upnLogon = { pc: m.id, txt: String(txt).trim().toLowerCase(), t: S.clock };
  m.cwd = `C:\\Users\\${u.sam}`; m.fs[m.cwd] = m.fs[m.cwd] || { t: "d" };
  applyUser(m, "logon");
  return { ok: true };
}
function signOut(m) { m.sess = null; }
const sessName = (m) => (!m.sess ? "" : m.sess.local ? `${m.name}\\${m.sess.user}` : `${LAB.nb}\\${m.sess.user}`);
// サーバーのターミナルは管理者（ドメインに入ったあとは CORP\Administrator）で操作している想定
const termUser = (m) => (m.kind === "client" ? sessName(m) : m.dom ? `${LAB.nb}\\Administrator` : `${m.name}\\Administrator`);
const termIsAdmin = (m) => (m.kind === "client" ? !!(m.sess && m.sess.admin) : true);
function termToken(m) {
  if (m.kind === "client") return m.sess && !m.sess.local ? new Set(m.sess.tok) : new Set(["everyone", "authenticated users"]);
  const a = S.ad && m.dom ? bySam("Administrator") : null; return a ? tokenOf(a) : new Set(["everyone", "administrators"]);
}

// ---- 共有フォルダー（\\FS01\Sales など） ----
function uncParse(p) { const x = String(p || "").replace(/\//g, "\\").match(/^\\\\([^\\]+)(?:\\([^\\]+))?(?:\\(.*))?$/); return x ? { host: x[1], share: x[2] || "", rest: (x[3] || "").replace(/\\+$/, "") } : null; }
function shareAccess(m, unc, write, tokOverride) {
  const u = uncParse(unc); if (!u) return { ok: false, msg: "パスの形式が正しくありません。" };
  const dfs = dfsResolve(m, u); if (dfs) { if (dfs.target) { const r = shareAccess(m, dfs.target, write, tokOverride); if (r.ok && m.sess && !tokOverride) S.track.dfs = { ...(S.track.dfs || {}), [`${nk(m.sess.user)}|${nk(dfs.folder)}`]: S.clock }; return r.ok ? { ...r, dfs: dfs.path } : r; } return dfs; }
  const r = resolveName(m, u.host);
  const npath = `\\\\${u.host} にアクセスできません。名前のつづりを確認してください。ネットワークに問題がある可能性があります。\n\nエラー コード: 0x80070035\nネットワーク パスが見つかりません。`;
  if (!r.ok || !r.ip) return { ok: false, msg: npath, code: "dns" };
  const c = tcp(m, r.ip, 445); if (!c.ok) return { ok: false, msg: npath, code: "net" };
  const srv = c.d;
  if (!u.share) return { ok: true, srv, list: Object.values(srv.shares) };
  const sk = Object.keys(srv.shares).find((k) => nk(k) === nk(u.share)); const sh = sk && srv.shares[sk];
  if (!sh) return { ok: false, msg: `\\\\${u.host}\\${u.share} にアクセスできません。\n\nネットワーク名が見つかりません。`, code: "noshare" };
  const sess = m.sess;
  if (!tokOverride && (!sess || sess.local)) return { ok: false, msg: `\\\\${u.host}\\${u.share} にアクセスできません。ローカル アカウントでは、ドメインの共有フォルダーの資格情報がありません（ドメインのユーザーでサインインし直します）。`, code: "local" };
  if (!tokOverride && !locateDc(m).ok && !sess.cached) return { ok: false, msg: npath, code: "auth" };
  const tok = tokOverride || new Set(sess.nt || sess.tok);
  const sp = sh.acc.filter((a) => tok.has(pKey(a.who))).map((a) => a.r);
  const shareOk = write ? sp.some((x) => x === "Full" || x === "Change") : sp.length > 0;
  const path = sh.path + (u.rest ? "\\" + u.rest : "");
  const fk = fsKey(srv, path);
  if (!fk) return { ok: false, msg: `\\\\${u.host}\\${u.share}${u.rest ? "\\" + u.rest : ""} が見つかりません。`, code: "nopath" };
  const nt = ntfsAllows(srv, fk, tok, write);
  if (!shareOk || !nt) return { ok: false, msg: `\\\\${u.host}\\${u.share} にアクセスできません。このネットワーク リソースを使用するアクセス許可がない可能性があります。アクセス許可があるかどうかをこのサーバーの管理者に問い合わせてください。\n\nアクセスが拒否されました。`, code: "denied", why: !shareOk ? "share" : "ntfs" };
  if (!tokOverride && sess) S.track.acc[`${nk(sess.user)}|${nk(sh.name)}|${write ? "w" : "r"}`] = S.clock;
  return { ok: true, srv, sh, path: fk };
}
const listDir = (m, p) => Object.keys(m.fs).filter((k) => k !== p && nk(parentPath(k)) === nk(p) && k.length > p.length).sort();

// ---- Windows LAPS（PC のローカル管理者のパスワードを AD に保管して自動で変える） ----
function lapsPol(m) { const s = (m.gp.comp && m.gp.comp.set) || {}; if (s.lapsDir !== "Active Directory") return null; return { acct: s.lapsAcct || "Administrator", len: s.lapsLen || 14, age: s.lapsAge || 30 }; }
function lapsProcess(m, force) {
  const p = lapsPol(m); const c = compObj(m);
  if (!p || !c || isDc(m)) return { ok: false, why: "nopol" };
  if (!S.ad.lapsSchema) { logEv(m, "Application", 10059, "エラー", "Microsoft-Windows-LAPS", "Active Directory のスキーマが Windows LAPS 用に拡張されていません（Update-LapsADSchema）。"); return { ok: false, why: "schema" }; }
  if (!S.ad.lapsPerm.some((d) => dnKey(c.dn).endsWith(dnKey(d)))) { logEv(m, "Application", 10059, "エラー", "Microsoft-Windows-LAPS", "コンピューター アカウントに、自分の LAPS パスワードを AD に書き込む権限がありません（Set-LapsADComputerSelfPermission）。"); return { ok: false, why: "perm" }; }
  const ak = Object.keys(m.users).find((x) => nk(x) === nk(p.acct));
  if (!ak) { logEv(m, "Application", 10013, "エラー", "Microsoft-Windows-LAPS", `管理するアカウント '${p.acct}' が見つかりません。`); return { ok: false, why: "acct" }; }
  const due = !c.laps || nk(c.laps.acct) !== nk(ak) || S.clock >= c.laps.exp || force || c.laps.len !== p.len;
  if (due) {
    const cs = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!#%+=?@"; let pw = "";
    while (pw.length < p.len) pw += cs[Math.floor(rnd() * cs.length)];
    m.users[ak].pw = pw;
    c.laps = { acct: ak, pw, t: S.clock, exp: S.clock + p.age * 86400e3, len: p.len };
    logEv(m, "Application", 10018, "情報", "Microsoft-Windows-LAPS", `LAPS は、Active Directory のアカウント '${ak}' のパスワードを正常に更新しました。`);
  }
  m.laps = { t: c.laps.t, exp: c.laps.exp, acct: ak };
  return { ok: true, rotated: due };
}

// ---- gpresult の表示 ----
function gpresultText(m, scope) {
  const now = jst(S.clock); const day = `${now.y}/${pad2(now.mo)}/${pad2(now.d)}`;
  const ts = (t) => { const x = jst(t); return `${x.y}/${pad2(x.mo)}/${pad2(x.d)} (${pad2(x.h)}:${pad2(x.mi)}:${pad2(x.s)})`; };
  const who = m.kind === "client" ? sessName(m) : termUser(m);
  let o = `\nMicrosoft (R) Windows (R) オペレーティング システム グループ ポリシーの結果ツール v2.0\n© Microsoft Corporation. All rights reserved.\n\n作成日時: ${day} (${pad2(now.h)}:${pad2(now.mi)}:${pad2(now.s)})\n\n\n${m.name} 上の ${who} の RSOP データ\n${"-".repeat(40)}\n\n`;
  o += `オペレーティング システムの構成:        ${isDc(m) ? "プライマリ ドメイン コントローラー" : m.kind === "server" ? "メンバー サーバー" : "メンバー ワークステーション"}\nオペレーティング システムのバージョン:  10.0.${m.build}\nサイト名:                              ${m.dom ? LAB.site : "N/A"}\n移動ユーザー プロファイル:              N/A\nローカル プロファイル:                  C:\\Users\\${(m.sess && m.sess.user) || "Administrator"}\n低速リンクで接続しました:              いいえ\n\n`;
  const sec = (title, dn, gp, err, groups) => {
    let t = `\n${title}\n${"-".repeat(wcw(title))}\n    ${dn}\n\n`;
    if (!gp) return t + `    ${err || "グループ ポリシーはまだ適用されていません。"}\n`;
    t += `    最後にグループ ポリシーが適用された時刻: ${ts(gp.t)}\n    グループ ポリシーの適用元:              ${M(gp.dc).name}.${LAB.domain}\n    グループ ポリシー低速リンクのしきい値:  500 kbps\n    ドメイン名:                             ${LAB.nb}\n    ドメインの種類:                         Windows 2008 以降\n\n`;
    if (err) t += `    （最後の更新は失敗しています: ${err}）\n\n`;
    t += `    適用されたグループ ポリシー オブジェクト\n    -----------------------------\n${gp.applied.length ? gp.applied.map((a) => "        " + a.name).join("\n") : "        N/A"}\n\n`;
    t += `    以下の GPO はフィルターで除外されたため適用されませんでした\n    -------------------------------------------------------------------------------\n        Local Group Policy\n            フィルター:  未適用 (空)\n\n${gp.filtered.map((f) => `        ${f.name}\n            フィルター:  ${f.why}\n`).join("\n")}\n`;
    t += `    ${title.startsWith("コンピューター") ? "コンピューター" : "ユーザー"}は以下のセキュリティ グループの一部です\n    ---------------------------------------------------\n${groups.map((g) => "        " + g).join("\n")}\n`;
    return t;
  };
  const gname = (k) => { const g = adObjs().find((o) => (o.cls === "group" && nk(o.sam) === k)); return g ? g.sam : WK[k] ? WK[k].replace(/^.*\\/, "") : null; };
  if (!m.dom) return o + "\nこのコンピューターはドメインに参加していないため、ローカル グループ ポリシーだけが適用されています。\n";
  const c = compObj(m);
  if (scope !== "user") {
    if (m.kind === "client" && !termIsAdmin(m)) o += "\nコンピューターの設定\n--------------------\n    （コンピューターの設定を見るには、管理者として実行します）\n";
    else o += sec("コンピューターの設定", c ? c.dn : "", m.gp.comp, m.gp.err, (m.ctok || []).map(gname).filter(Boolean));
  }
  if (scope !== "computer") {
    if (m.kind === "client") {
      if (!m.sess) o += "\nユーザーの設定\n--------------\n    サインインしているユーザーがいません。\n";
      else if (m.sess.local) o += `\nユーザーの設定\n--------------\n    ${m.sess.user} はローカル アカウントのため、ドメインのグループ ポリシーは適用されません。\n`;
      else { const u = S.ad.objs[m.sess.guid]; o += sec("ユーザーの設定", u ? u.dn : "", m.sess.gp, m.sess.gpErr, m.sess.tok.map(gname).filter(Boolean)); }
    } else {
      const a = bySam("Administrator"); const r = userRsop(m, a); o += sec("ユーザーの設定", a.dn, { t: (m.gp.comp || {}).t || S.clock, dc: (m.gp.comp || {}).dc || (dcsUp()[0] || m).id, applied: r.applied, filtered: r.filtered }, "", [...tokenOf(a)].map(gname).filter(Boolean));
    }
  }
  return o;
}
// GPO の設定の一覧（Get-GPOReport と GPMC の「設定」タブ）
function gpoReportLines(g) {
  const out = [];
  for (const side of ["c", "u"]) {
    const keys = Object.keys(g.set).filter((k) => GSET[k] && GSET[k].s === side);
    const groups = [...new Set(keys.map((k) => GSET[k].g))];
    for (const gr of groups) { out.push({ h: GGRP[gr] }); for (const k of keys.filter((k) => GSET[k].g === gr)) out.push({ k, n: GSET[k].n, v: valText(k, g.set[k]) }); }
    if (side === "c" && g.set._dcRights) out.push({ h: "コンピューターの構成 > ポリシー > Windows の設定 > セキュリティの設定 > ローカル ポリシー > ユーザー権利の割り当て" }, { n: "（既定の設定。DC へのサインインやバックアップなどの権利）", v: "" });
    if (side === "u" && (g.printers || []).length) { out.push({ h: PRN_GRP }); for (const p of g.printers) out.push({ n: p.path, v: `${p.act || "更新"}${p.def ? "・通常使うプリンター" : ""}${p.ilt ? "・対象: セキュリティ グループ " + p.ilt : ""}` }); }
    if (side === "u" && g.drives.length) { out.push({ h: DRV_GRP }); for (const d of g.drives) out.push({ n: `${d.letter} ドライブ`, v: `${d.act}・${d.path}${d.label ? "（" + d.label + "）" : ""}${d.ilt ? "・対象: セキュリティ グループ " + d.ilt : ""}` }); }
  }
  if (g.reg.length) { out.push({ h: "その他のレジストリ値（Set-GPRegistryValue）" }); for (const r of g.reg) out.push({ n: `${r.key}\\${r.name}`, v: `${r.type} ${r.val}` }); }
  return out;
}
function valText(k, v) { const d = GSET[k]; if (d.t === "bool") return v ? "有効" : "無効"; if (d.t === "num") return `${v} ${d.u || ""}`.trim(); return String(v); }
