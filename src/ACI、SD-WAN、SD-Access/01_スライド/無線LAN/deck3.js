// 資料③:設定・構築の流れ(Catalyst 9800 を一から)
const { makeDeck } = require('./lib');
const { mk } = require('./wlcom');
(async () => {
  const d = await makeDeck({
    title: 'Cisco 無線 LAN 入門③ 設定・構築の流れ',
    footer: 'Cisco 無線 LAN 入門 ③  設定・構築の流れ(Catalyst 9800 を一から)  |  Catalyst 9800 17.12',
  });
  const S = mk(d);
  require('./deck3a')(d, S);
  require('./deck3b')(d, S);
  await d.save('/home/claude/wldeck/out/無線LAN_資料③_設定・構築の流れ.pptx');
  console.log('saved');
})().catch((e) => { console.error(e); process.exit(1); });
