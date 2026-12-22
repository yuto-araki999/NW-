const path = require('path');
const fs = require('fs');
const { makeDeck } = require('./lib');
const OUT = process.env.OUT_DIR || path.join(__dirname, '..', 'out');
const DECKS = {
  a1: { kind: 'aws', file: 'AWS①_AWSとは_概念・メリット・できること.pptx', title: 'AWS 編① AWSとは（クラウドの考え方・メリット・できること）', footer: 'AWS 編 ①  AWSとは' },
  a2: { kind: 'aws', file: 'AWS②_概念と主要サービス.pptx', title: 'AWS 編② 概念と主要サービス', footer: 'AWS 編 ②  概念と主要サービス' },
  a3: { kind: 'aws', file: 'AWS③_現場でよく使われる構成.pptx', title: 'AWS 編③ 現場でよく使われる構成', footer: 'AWS 編 ③  現場でよく使われる構成' },
  a4: { kind: 'aws', file: 'AWS④_構築_進め方と手順.pptx', title: 'AWS 編④ 構築の進め方と手順', footer: 'AWS 編 ④  構築の進め方と手順' },
  j1: { kind: 'jp1', file: 'JP1①_JP1とは_全体像・メリット・できること.pptx', title: 'JP1 編① JP1とは（全体像・メリット・できること）', footer: 'JP1 編 ①  JP1とは' },
  j2: { kind: 'jp1', file: 'JP1②_製品と機能.pptx', title: 'JP1 編② 製品と機能', footer: 'JP1 編 ②  製品と機能' },
  j3: { kind: 'jp1', file: 'JP1③_連携と現場の構成.pptx', title: 'JP1 編③ 連携と現場の構成', footer: 'JP1 編 ③  連携と現場の構成' },
  j4: { kind: 'jp1', file: 'JP1④_構築_進め方と手順.pptx', title: 'JP1 編④ 構築の進め方と手順', footer: 'JP1 編 ④  構築の進め方と手順' },
  w1: { kind: 'windows', file: 'WindowsServer①_WindowsServerとは_ADの全体像.pptx', title: 'Windows Server 編① Windows Server とは・Active Directory の全体像', footer: 'Windows Server 編 ①  Windows Server とは・AD の全体像' },
  w2: { kind: 'windows', file: 'WindowsServer②_ADの概念と機能.pptx', title: 'Windows Server 編② AD の概念と機能', footer: 'Windows Server 編 ②  AD の概念と機能' },
  w3: { kind: 'windows', file: 'WindowsServer③_現場でよく使われる構成.pptx', title: 'Windows Server 編③ 現場でよく使われる構成', footer: 'Windows Server 編 ③  現場でよく使われる構成' },
  w4: { kind: 'windows', file: 'WindowsServer④_構築_進め方と手順.pptx', title: 'Windows Server 編④ 構築の進め方と手順', footer: 'Windows Server 編 ④  構築の進め方と手順' },
  w5: { kind: 'windows', file: 'WindowsServer⑤_AD以外の役割と機能.pptx', title: 'Windows Server 編⑤ AD 以外の役割と機能', footer: 'Windows Server 編 ⑤  AD 以外の役割と機能' },
  p1: { kind: 'physical', file: '物理サーバー①_概念と種類.pptx', title: '物理サーバー編① サーバーの概念と種類', footer: '物理サーバー編 ①  サーバーの概念と種類' },
  p2: { kind: 'physical', file: '物理サーバー②_内部構造_ディレクトリ・ストレージ・DB.pptx', title: '物理サーバー編② 内部構造（ディレクトリ・ストレージ・DB）', footer: '物理サーバー編 ②  内部構造（ディレクトリ・ストレージ・DB）' },
  p3: { kind: 'physical', file: '物理サーバー③_作り方_設計・構築・テスト.pptx', title: '物理サーバー編③ 作り方（設計・構築・テスト）', footer: '物理サーバー編 ③  作り方（設計・構築・テスト）' },
  v1: { kind: 'virtual', file: '仮想サーバー①_概念と種類.pptx', title: '仮想サーバー編① 仮想化の概念と種類', footer: '仮想サーバー編 ①  仮想化の概念と種類' },
  v2: { kind: 'virtual', file: '仮想サーバー②_内部構造_仮想ディスク・仮想NW・DB.pptx', title: '仮想サーバー編② 内部構造（仮想ディスク・仮想ネットワーク・DB）', footer: '仮想サーバー編 ②  内部構造（仮想ディスク・仮想ネットワーク・DB）' },
  v3: { kind: 'virtual', file: '仮想サーバー③_作り方_基盤設計・VM構築・運用.pptx', title: '仮想サーバー編③ 作り方（基盤設計・VM構築・運用）', footer: '仮想サーバー編 ③  作り方（基盤設計・VM構築・運用）' },
};
(async () => {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(DECKS);
  const allReport = {};
  for (const id of ids) {
    const m = DECKS[id];
    const D = makeDeck(m.kind, m);
    D.useQuiz(require('./quiz/' + id));
    await require('./' + id)(D);
    D.finish(require('./sources')[id]);
    fs.mkdirSync(OUT, { recursive: true });
    const out = path.join(OUT, m.file);
    await D.save(out);
    console.log('built', out, D.report.length ? `（はみ出しの見込み ${D.report.length} か所）` : '');
    if (process.env.REPORT) for (const r of D.report) console.log(`  ${id} p${r.slide} [${r.kind} ${r.size}pt] need ${r.need} > ${r.have} ${r.why} | ${r.title.slice(0, 16)} | ${r.text}`);
    allReport[id] = D.report;
  }
  if (process.env.REPORT) fs.writeFileSync(path.join(OUT, 'fit-report.json'), JSON.stringify(allReport, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
