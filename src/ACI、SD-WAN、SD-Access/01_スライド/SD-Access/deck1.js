// Deck 1: SD-Accessとは / 目的 / 構成要素 / 出来ること / 基本概念
const { makeDeck } = require('./lib');
const { mk } = require('./sdacom');
(async () => {
  const d = await makeDeck({
    title: 'Cisco SD-Access 入門① SD-Accessとは・目的・構成要素・出来ること・基本概念',
    footer: 'Cisco SD-Access 入門 ①  SD-Accessとは・目的・構成要素・出来ること・基本概念  |  Catalyst Center 2.3.7',
  });
  const S = mk(d);
  require('./deck1a')(d, S);
  require('./deck1b')(d, S);
  await d.save('/home/claude/sdadeck/out/SD-Access_資料①_SD-Accessとは・目的・構成要素・出来ること・基本概念.pptx');
  console.log('saved');
})().catch((e) => { console.error(e); process.exit(1); });
