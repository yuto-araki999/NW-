const { makeDeck } = require('./lib');
(async () => {
  for (const kind of ['physical','virtual']) {
  const D = makeDeck(kind, { title: 't', footer: '物理サーバー入門 ① サーバーの概念と種類' });
  D.titleSlide({ series: '物理サーバー編 ①', title: 'サーバーの概念と種類', subtitle: '役割・ハードウェア・筐体・OS・設置環境・冗長化の全体像をつかむ' });
  D.section('01', 'サーバーとは', 'サーバーは「機械の名前」ではなく「役割の名前」。まずはクライアントとの関係から押さえる');
  let s = D.slide('サーバーは「役割」の名前', '**サービスを提供する側**がサーバー、利用する側がクライアント。`httpd` が動けばPCでもサーバー');
  await D.cards(s, [
    { icon: 'FaServer', title: 'Webサーバー', body: ['HTMLや画像を返す', '- Apache / Nginx', '`80/tcp` `443/tcp`'] },
    { icon: 'FaDatabase', title: 'DBサーバー', body: 'データを保存・検索する\n**MySQL** / PostgreSQL', color: 'accent2' },
    { icon: 'FaHardDrive', title: 'ファイルサーバー', body: 'ファイルを共有する', color: 'accent5' },
  ], { x: 0.6, y: 1.8, w: 7.5, h: 2.4, cols: 3 });
  D.code(s, '# ホスト名を設定\nhostnamectl set-hostname web01   # 即時反映\nnmcli con mod ens192 ipv4.addresses 192.168.10.11/24', { x: 8.4, y: 1.8, w: 4.3, h: 2.4, title: 'コマンド例' });
  await D.callout(s, 'RAIDは**バックアップではない**。誤削除はそのまま全ディスクに反映される', { x: 0.6, y: 4.5, w: 7.5, h: 0.8, kind: 'warn' });
  D.table(s, [['ポート','用途'],['22','SSH'],['80','HTTP `httpd`']], { x: 8.4, y: 4.5, w: 4.3, colW: [1.2, 3.1] });
  s = D.slide('流れ', 'テスト');
  await D.flow(s, [{t:'要件定義', d:['何を作るか','非機能要件']},{t:'設計', d:'基本設計\nパラメータシート'},{t:'構築', d:'手順書どおり'},{t:'テスト', d:'単体・結合'},{t:'運用', d:'監視・保守'}], { x: 0.6, y: 1.8, w: 12.1, h: 2.3 });
  D.layers(s, [{t:'ハードウェア', fill:'accent3'},{t:'ハイパーバイザー', fill:'accent2'},{t:'VM', fill:'accent1'}], { x: 0.6, y: 4.4, w: 6, h: 2.3 });
  await D.steps(s, [{t:'ホスト名', d:'hostnamectl set-hostname'},{t:'IP', d:'nmcli'}], { x: 7, y: 4.4, w: 5.7 });
  require('fs').mkdirSync(require('path').join(__dirname, '..', 'out'), { recursive: true });
  await D.save(require('path').join(__dirname, '..', 'out', `test-${kind}.pptx`));
  }
})().catch(e => { console.error(e); process.exit(1); });
