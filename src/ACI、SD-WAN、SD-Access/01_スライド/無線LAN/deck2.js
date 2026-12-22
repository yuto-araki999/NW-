// 資料②:Catalyst 9800 の各機能・各項目
const { makeDeck } = require('./lib');
const { mk } = require('./wlcom');
(async () => {
  const d = await makeDeck({
    title: 'Cisco 無線 LAN 入門② Catalyst 9800 の各機能・各項目',
    footer: 'Cisco 無線 LAN 入門 ②  Catalyst 9800 の各機能・各項目  |  Catalyst 9800 17.12',
  });
  const S = mk(d);
  require('./deck2a')(d, S);
  require('./deck2b')(d, S);
  await d.save('/home/claude/wldeck/out/無線LAN_資料②_Catalyst9800の各機能・各項目.pptx');
  console.log('saved');
})().catch((e) => { console.error(e); process.exit(1); });
