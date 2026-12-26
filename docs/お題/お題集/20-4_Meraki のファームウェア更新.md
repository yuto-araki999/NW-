# Meraki のファームウェア更新

Cisco Meraki の機器のファームウェアを、ダッシュボードの Firmware upgrades から予約してあげる練習です。Meraki では機器に入って作業をしません。ネットワークごとに版と日時を決めると、その時刻にクラウドから機器が更新されます。自動で更新してよい時間帯（Upgrade window）と、14 日以内なら前の版に戻せる Rollback も使います。構築のお題 237、障害対応のお題 238（238-1〜238-5）。

確かめる項目は、このタブには書かず「試験項目一覧\_バージョンアップ.xlsx」（Excel、お題ごとのシート）にまとめています。手順・判定基準・切り戻しは「バージョンアップ作業シート.xlsx」（書きこみ用）に書いていきます。答えは 解答例 タブにあります。

| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |
| --- | --- | --- | --- | --- |
| 237 Cisco Meraki のファームウェアを更新する（Firmware upgrades・Upgrade window・Rollback） | 本社と大阪の支店の MX・MS を、止めてよい時間に予約してあげる。Upgrade window を決め、Rollback も試す | Meraki ダッシュボード、MX・MS、Firmware upgrades、Upgrade window、Rollback | ★★ | 1.5 時間 |
| 238 障害対応 Meraki のファームウェア更新のトラブル | お題 237 の途中で起きた 5 つの障害を直す | 途中の版（step）、Meraki が決めた予定、オフラインの機器、Beta の版、戻せる期限 | ★★ | 1.5 時間 |

## Cisco Meraki のファームウェア更新の基本

Meraki の機器のファームウェアは、ダッシュボードからネットワークごと・製品ごと（MX・MS など）にあげます。機器にファイルを入れる作業はありません。予定の時刻になると、機器がクラウドからファームウェアを受け取り、自分で再起動します。

### 画面

| 画面 | やること |
| --- | --- |
| Organization › Monitor › Firmware upgrades › Overview | ネットワークごと・製品ごとの版（Current version）と、新しい版があるか |
| Schedule Upgrades | 製品（Security appliance・Switch など）→ 目当ての版 → ネットワーク → 時刻（Perform the upgrade now か Schedule the upgrade for）→ Submit |
| Scheduled changes | 入っている予定（Meraki が自動で入れたものも）。時刻を変える・やめる |
| Rollback | あげてから 14 日以内なら、前の版に戻せる（理由を選び、今すぐか予定で） |
| Network-wide › General › Firmware upgrades の Upgrade window | Meraki が自動で予定を入れるときの曜日と時刻。予定は 7〜14 日前にメールで知らされる |

（このサンドボックスでは、5 つを MERAKI のダッシュボードの Firmware upgrades タブにまとめています）

### 版の種類（Release type）

| 種類 | 意味 |
| --- | --- |
| Stable | 本番で使う版 |
| Stable Release Candidate | Stable になる手前の版（サポートはある） |
| Beta | 試しの版。本番では使わない、という決まりの会社が多い |

### 気をつけること

- MX が再起動するあいだ（実機では数分）、その拠点はインターネットにも VPN にも出られない。MS が再起動するあいだ、そのスイッチの PC は使えない
- メジャー（MX 17 → MX 18 など）をまたぐときは、決まった版を経由しないとあげられないことがある（Meraki の資料の例：MX 17.10.2 → MX 18.107.2 → MX 18.107.8）
- Upgrade window を業務の外にしておく。しておかないと、Meraki の自動の予定が業務時間に入る
- オフラインの機器はファームウェアを受け取れない（このサンドボックスでは、オンラインになるまで Waiting のまま）
- Rollback は 14 日以内。過ぎたら、Schedule Upgrades で目当ての版を選ぶ（このサンドボックスでの扱い）
- MS には、何台かずつ順にあげる Staged upgrades もある（このサンドボックスにはありません）

## お題 237 Cisco Meraki のファームウェアを更新する（Firmware upgrades・Upgrade window・Rollback）

お題 265 でつくった Meraki の本社（Tokyo-HQ：HQ-MX）と大阪の支店（Osaka-Branch：BR-MX・BR-MS）のファームウェアをあげます。テンプレートは「お題 237 Cisco Meraki のファームウェアを更新する（Firmware upgrades・Upgrade window・Rollback）」です。

### いまの版と目当ての版

| ネットワーク | 製品 | いま | 目当て |
| --- | --- | --- | --- |
| Tokyo-HQ | Security appliance（HQ-MX） | MX 18.107.2 | MX 18.107.8（Stable） |
| Osaka-Branch | Security appliance（BR-MX） | MX 18.107.2 | MX 18.107.8（Stable） |
| Osaka-Branch | Switch（BR-MS） | MS 15.21.1 | MS 16.9（Stable） |

（版の番号はラボ用の値です。MX の番号の並びは Meraki の資料の例に合わせています）

### やること

1. **Overview**：MERAKI をクリック → Firmware upgrades → Overview。3 つとも Upgrade available
2. **Upgrade window**：Tokyo-HQ を Sun 02:00、Osaka-Branch を Sun 03:00 にして保存
3. **支店の MX**：Schedule Upgrades で Product を Security appliance（MX）、Networks で Osaka-Branch だけにチェックして「選んだネットワークで版を見直す」、MX 18.107.8 を選び、Schedule the upgrade for（次の Upgrade window）で Submit
4. **見守る**：Scheduled changes に日曜 03:00 の予定。（シミュレーター）「予定の時刻まで時計を進める」を押す。BR-MX の再起動のあいだ PC01 から `ping 10.249.10.10` が届かず、終わると届く。Event log に再起動と新しい版
5. **本社の MX**：Tokyo-HQ も MX 18.107.8 に（本社は Auto VPN の Hub。止まるとすべての支店から本社に届かなくなるので、支店で問題がないのを見てから）
6. **支店の MS**：Product を Switch（MS）にして、Osaka-Branch を MS 16.9 に
7. **事後確認**：Overview で 3 つとも Up to date。PC01 から `ping 10.249.10.10`。Rollbacks に 3 つの更新が出ている（14 日以内なら戻せる）
8. **作業シート**：予定の時刻・止まる拠点と時間・判定基準・切り戻し（Rollback）を書く

### つまずきやすい点

- Perform the upgrade now は、すぐ再起動する。業務時間に押さない
- 本社（Hub）と支店を同じ時刻にあげると、支店はしばらく本社に届かない。本社は支店のあと（または別の日）に
- 目当ての版が薄くて選べないときは、下の説明を読む（メジャーをまたぐときは、決まった版を経由する。お題 238-1）
- Beta を選ばない（お題 238-4）

### 考えてみよう

答えは「解答例」タブのお題 237 の最後にあります。

1. CLI でファイルを入れる機器（お題 229 の Catalyst）と比べて、Meraki のファームウェアの更新は何が楽で、何に気をつけますか。
2. Upgrade window を設定しておかないと、どんなことが起きますか。
3. 支店が 50 あるとき、どんな順番で、何回に分けてあげますか。
4. Rollback が 14 日以内に限られているのは、なぜだと思いますか。

### 変更課題

大阪の支店に MS を 1 台足して、2 台にします（BR-MS2）。2 台の MS を同時に再起動したくありません。

- 考え方：実機では MS の Staged upgrades（スイッチを何台かずつのグループに分けて、順にあげる）を使う
- ヒント：このサンドボックスには Staged upgrades がないので、手順書に「実機では Staged upgrades で BR-MS → BR-MS2 の順に」と書く

### 確かめる項目

確かめる項目は「試験項目一覧\_バージョンアップ.xlsx」の「お題 237」シートにあります。

## お題 238 障害対応 Meraki のファームウェア更新のトラブル

お題 237 の途中で起きた障害です。テンプレートは「お題 238-N …（障害あり）」です。

Meraki のファームウェアの障害では、Firmware upgrades の Overview（Current version・Release type）、Scheduled changes（予定と機器ごとの状態）、Upgrade window、Event log が手がかりになります。

### 238-1 支店の MX だけ MX 18.107.8 が選べない

> 申告（情報システム）：本社の MX は MX 18.107.8 にした。倉庫にあった MX を入れかえた大阪の支店も同じ版にしたいが、Schedule Upgrades で Osaka-Branch を選ぶと MX 18.107.8 が選べない（薄くなっている）。

ヒント：Overview の Osaka-Branch の Current version。MX 18.107.8 の下の説明。

### 238-2 Meraki から「水曜 10:00 に支店の MX をあげる」とメールが来た

> 申告（総務）：Meraki から、大阪の支店の MX を次の水曜の 10:00 にアップグレードするとメールが来た。営業時間のど真ん中。止まるのは困る。誰かがそう設定したのか？

ヒント：Scheduled changes。Osaka-Branch の Upgrade window。

### 238-3 支店のスイッチの更新が終わらない

> 申告（情報システム）：Osaka-Branch の MS を MS 16.9 にする予定を、けさ 3 時に入れておいた。もう昼なのに Scheduled changes が終わっていない。支店から：「先週から、PC01・PC02 がつながらないことがある」。

ヒント：Scheduled changes の MS の行の中身。BR-MS はオンラインか。構成図のケーブル。

### 238-4 支店のスイッチが Beta の版になっていた

> 申告（情報システム）：おととい、支店のスイッチを「いちばん新しい版」にした。あとで見たら MS 17.1.3 は Beta だった。本番で Beta は使わない決まり。元の版に戻したい。

ヒント：Overview の Release type。Rollbacks。

### 238-5 支店のスイッチを前の版に戻せない

> 申告（情報システム）：支店のスイッチを MS 17.1.3（Beta）にしてしまったのに気づいた。Rollbacks に Rollback のボタンがない。どうすれば戻せる？

ヒント：Rollbacks の「いつあげたか」。Schedule Upgrades の Switch の版の一覧。

### 直したあとの確認

申告ごとの確認（5 件）は「試験項目一覧\_バージョンアップ.xlsx」の「お題 238」シートにあります。
