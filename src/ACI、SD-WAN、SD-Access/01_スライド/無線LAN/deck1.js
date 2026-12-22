// 資料①:無線 LAN・WLC とは / 目的 / 構成要素 / できること / 基本概念
const { makeDeck } = require('./lib');
const { mk } = require('./wlcom');
(async () => {
  const d = await makeDeck({
    title: 'Cisco 無線 LAN 入門① 無線 LAN・WLC とは・目的・構成要素・できること・基本概念',
    footer: 'Cisco 無線 LAN 入門 ①  無線 LAN・WLC とは・目的・構成要素・できること・基本概念  |  Catalyst 9800 17.12',
  });
  const S = mk(d);
  require('./deck1a')(d, S);
  require('./deck1b')(d, S);
  await d.save('/home/claude/wldeck/out/無線LAN_資料①_無線LAN・WLCとは・目的・構成要素・できること・基本概念.pptx');
  console.log('saved');
})().catch((e) => { console.error(e); process.exit(1); });
