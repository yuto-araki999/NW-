// Deck 2: SD-Access の各機能・各項目
const { makeDeck } = require('./lib');
const { mk } = require('./sdacom');
(async () => {
  const d = await makeDeck({
    title: 'Cisco SD-Access 入門② SD-Accessの各機能・各項目',
    footer: 'Cisco SD-Access 入門 ②  SD-Accessの各機能・各項目  |  Catalyst Center 2.3.7',
  });
  const S = mk(d);
  require('./deck2a')(d, S);
  require('./deck2b')(d, S);
  await d.save('/home/claude/sdadeck/out/SD-Access_資料②_SD-Accessの各機能・各項目.pptx');
  console.log('saved');
})().catch((e) => { console.error(e); process.exit(1); });
