// Deck 3: 設定・構築の流れ
const { makeDeck } = require('./lib');
const { mk } = require('./sdacom');
(async () => {
  const d = await makeDeck({
    title: 'Cisco SD-Access 入門③ 設定・構築の流れ',
    footer: 'Cisco SD-Access 入門 ③  設定・構築の流れ  |  Catalyst Center 2.3.7',
  });
  const S = mk(d);
  require('./deck3a')(d, S);
  require('./deck3b')(d, S);
  await d.save('/home/claude/sdadeck/out/SD-Access_資料③_設定・構築の流れ.pptx');
  console.log('saved');
})().catch((e) => { console.error(e); process.exit(1); });
