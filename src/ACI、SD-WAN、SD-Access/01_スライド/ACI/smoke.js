const { makeDeck, MX, CW, TOP } = require('./lib');
(async () => {
  const d = await makeDeck({ title: 'smoke', footer: 'Cisco ACI 入門 ① | APIC 6.1' });
  const C = d.C;
  d.title({ kicker: 'Cisco ACI 学習シリーズ 1/3', title: 'Cisco ACI 入門 ①', subtitle: 'ACIとは・目的・機器・できること・基本概念', meta: '対象:APIC 6.1(x) / ACIモードスイッチ 16.1(x)' });
  d.section('01', 'ACIとは', 'まずは「ACIって何者?」を一言で言えるようになろう');
  let s = d.content('ACIを一言でいうと', '「やりたいこと(ポリシー)を書くと、ネットワーク全体を自動で設定してくれる仕組み」');
  d.cards(s, [
    { icon: 'FaCubes', head: 'Application', body: 'アプリが必要とする通信を起点に考える' },
    { icon: 'FaBullseye', head: 'Centric', body: ['機器や配線ではなく', '“アプリ”を中心に設計'] },
    { icon: 'FaNetworkWired', head: 'Infrastructure', body: 'スイッチ群とコントローラからなるDCネットワーク基盤' },
  ], { x: MX, y: TOP, w: CW, h: 2.2, cols: 3 });
  d.point(s, 'ACI は Cisco 社のデータセンター向け SDN ソリューション。スイッチ(Nexus 9000)とコントローラ(APIC)をセットで使います');
  s = d.content('テーブルとフロー', 'テスト');
  d.table(s, ['観点', '従来', 'ACI'], [['設定方法', '1台ずつCLI', 'APICから一括'], ['通信の許可', '基本すべて許可', '基本すべて拒否']], { x: MX, y: TOP, w: CW, colW: [2.5, 4.8, 4.833] });
  d.flowH(s, [{ head: '意図を定義', body: 'WebとAppを8080で' }, { head: 'APICが変換', body: ['必要なLeafを判断', 'zoning-ruleを生成'] }, { head: '自動展開', body: 'Leafに反映' }], { x: MX, y: 3.4, w: CW, h: 2.2 });
  s = d.content('ノードと線', 'テスト');
  d.node(s, 'Spine 201', { kind: 'spine', x: 2, y: 2, w: 1.6, h: 0.6 });
  d.node(s, 'Leaf 101', { kind: 'leaf', x: 1, y: 4, w: 1.6, h: 0.6, sub: 'N9K-C93180YC-FX3' });
  d.node(s, 'APIC1', { kind: 'apic', x: 4, y: 5.5, w: 1.6, h: 0.6 });
  d.line(s, 2.8, 2.6, 1.8, 4, { color: C.accent4, width: 2 });
  d.arrow(s, 1.8, 4.6, 4.8, 5.5, { color: C.accent5, width: 2, dash: 'dash' });
  d.guiPath(s, ['Tenants', 'TN_Sample', 'Networking', 'VRFs'], { x: 6, y: 2, w: 6.5 });
  d.codeBox(s, 'POST https://<APIC>/api/mo/uni.json\n{"fvTenant": {"attributes": {"name": "TN_Sample"}}}', { x: 6, y: 3, w: 6.5, h: 1.3, label: 'REST API 例' });
  d.compare(s, { head: '従来', items: ['a', 'b'] }, { head: 'ACI', color: C.accent1, items: [{ head: '一括', text: '設定' }, { text: 'x', sub: ['y', 'z'] }] }, { x: 6, y: 4.5, w: 6.5, h: 2.2 });
  d.agenda('目次', 'この資料の流れ', [{ no: '01', title: 'ACIとは', desc: '一言でいうと' }, { no: '02', title: '目的' }, { no: '03', title: '機器' }, { no: '04', title: '出来ること' }, { no: '05', title: '概念' }, { no: '06', title: 'まとめ' }]);
  d.end('おつかれさまでした', ['次は資料②', '資料③']);
  await d.save('/home/claude/aci/out/smoke.pptx');
  console.log('ok');
})().catch((e) => { console.error(e); process.exit(1); });
