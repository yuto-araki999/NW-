## お題 231 Cisco Meraki のファームウェアを更新する（Firmware upgrades・Upgrade window・Rollback）

画面の動きはシミュレーターのものです（日時・版の番号はラボ用の値）。MERAKI をクリックして、ダッシュボードの Firmware upgrades タブで操作します。

### 1. Overview

| Network | Product | Current version | Status |
| --- | --- | --- | --- |
| Tokyo-HQ | Security appliance（MX） | MX 18.107.2（Stable） | Upgrade available |
| Osaka-Branch | Security appliance（MX） | MX 18.107.2（Stable） | Upgrade available |
| Osaka-Branch | Switch（MS） | MS 15.21.1（Stable） | Upgrade available |

PC01 から ping 10.249.10.10 が届く（Auto VPN で本社へ）。

### 2. Upgrade window

Upgrade window で Tokyo-HQ を Sun 02:00、Osaka-Branch を Sun 03:00 にして、それぞれ保存。Event log に「Upgrade window を Sun 03:00 にしました」。

### 3. 支店の MX の予定

Schedule Upgrades で Product を Security appliance（MX）→ 選ぶ。Networks で Osaka-Branch だけにチェック →「選んだネットワークで版を見直す」。Target version の MX 18.107.8（Stable）を選び、Upgrade time は Schedule the upgrade for（次の Upgrade window）→ Submit。

Scheduled changes：

| Network | Product | Change | Time | Status |
| --- | --- | --- | --- | --- |
| Osaka-Branch | Security appliance（MX） | MX 18.107.2 → MX 18.107.8 | 2026-12-27 03:00（Sun） | Scheduled |

### 4. 予定の時刻

（シミュレーター）「予定の時刻まで時計を進める」を押す。Status が In progress、BR-MX が Rebooting になる。そのあいだ PC01 から ping 10.249.10.10 は届かない（BR-MX が止まっているので、支店はインターネットにも VPN にも出られない）。少しすると BR-MX が MX 18.107.8 で起動し、Status が Completed、ping も届く。

Event log：

```
Security appliance（MX） のファームウェアの更新を始めました（MX 18.107.2 → MX 18.107.8）
BR-MX（Q2KN-7MXB-R249）が MX 18.107.8 を受け取り、再起動しています
BR-MX（Q2KN-7MXB-R249）がオフラインになった：クラウドがない
BR-MX（Q2KN-7MXB-R249）が MX 18.107.8 で起動しました
BR-MX（Q2KN-7MXB-R249）がオンラインになった
Security appliance（MX） が MX 18.107.8 になりました
```

### 5〜6. 本社の MX・支店の MS

支店で問題がないのを確かめてから、Tokyo-HQ の MX を MX 18.107.8 に（本社が止まるあいだ、支店から本社に届かない）。Product を Switch（MS）にして、Osaka-Branch を MS 16.9 に。BR-MS の再起動のあいだは PC01・PC02 が使えない。

### 7. 事後確認

Overview で 3 つとも Up to date（MX 18.107.8・MX 18.107.8・MS 16.9）。PC01 から ping 10.249.10.10 が届く。Rollbacks に 3 つの更新が出て、Rollback ボタンがある（14 日以内）。

### 考えてみよう（答え）

1. ファイルを探して入れる・MD5 を比べる・install のコマンドを打つ、がいりません。予定を入れれば、機器が自分で受け取って再起動し、たくさんの拠点をまとめてあげられます。気をつけるのは、再起動で拠点が止まること（とくに MX）、予定の時刻（Upgrade window）、Hub を止める影響、機器がオンラインでないと受け取れないことです。
2. Meraki が新しい版の予定を自動で入れるとき、Upgrade window の時間（業務時間かもしれない）に入ります。メールで知らせが来ても、見落とすと業務中に拠点が止まります。
3. まず影響の小さい 1〜2 拠点であげて様子を見ます。次に何拠点かずつ（地域ごとなど）を、それぞれの Upgrade window で。Hub（本社やデータセンター）は最後に、別の日に。
4. 長くたつと、そのあいだに設定が新しい版の機能に合わせて変わっていたり、古い版がサポートから外れたりして、前の版に戻すと困ることがあるからだと考えられます（Meraki の資料に理由は書かれていないので、要確認）。

## お題 232 障害対応 Meraki のファームウェア更新のトラブル

### 232-1 支店の MX だけ MX 18.107.8 が選べない

**原因**：倉庫にあった MX に入れかえたので、Osaka-Branch の MX は MX 17.10.2（古いメジャー）。メジャーをまたぐときは、決まった版（MX 18.107.2）を経由しないとあげられない。

**確かめ方**：Overview の Osaka-Branch の Current version が MX 17.10.2。Schedule Upgrades の MX 18.107.8 の下に「（シミュレーター）MX 17.10.2 から MX 18.107.8 へは、先に MX 18.107.2（MX 18 の決まった版）にします」。

**直し方**：まず MX 18.107.2 にあげる（Upgrade window で）。終わったら、もう一度 Schedule Upgrades で MX 18.107.8 にあげる。2 回再起動するので、2 回ぶんの止まる時間を見込む。

**再発防止**：倉庫の予備の機器は、ときどき電源を入れて版をそろえておく。入れかえの手順書に「版の確認」を入れる。

### 232-2 Meraki から「水曜 10:00 に支店の MX をあげる」とメールが来た

**原因**：Osaka-Branch の Upgrade window が Wed 10:00（営業時間）になっていた。Meraki が新しい版の予定を自動で入れるとき、Upgrade window の時刻に入れる。誰かが手で入れた予定ではない（Event log に「Meraki が … 予定を入れました」）。

**確かめ方**：Scheduled changes に Osaka-Branch・MX 18.107.8・2026-12-30 10:00（Wed）。Upgrade window の Osaka-Branch が Wed 10:00。

**直し方**：Upgrade window を Sun 03:00 にして保存し、Scheduled changes の予定を「次の window」にする（日曜 03:00 になる）。いまあげたくないなら Cancel。

**再発防止**：全部のネットワークの Upgrade window を業務の外にそろえる。Meraki からのお知らせのメールを受け取る人を決めておく。

### 232-3 支店のスイッチの更新が終わらない

**原因**：BR-MS のアップリンク（BR-MX とのケーブル）が抜けていて、BR-MS がオフライン。オフラインの機器はファームウェアを受け取れないので、予定の時刻を過ぎても Waiting のまま（PC がつながらないのも同じ原因）。

**確かめ方**：Scheduled changes の MS の行に「Q2HP-3MSW-B249：Waiting（オフラインなので、ファームウェアを受け取れません）」。Overview・Event log で BR-MS がオフライン。構成図で BR-MX Gi0/1 と BR-MS Gi0/1 のケーブルが down。

**直し方**：ケーブルをつなぐ（構成図のケーブルをクリック）。BR-MS がオンラインになると、ファームウェアを受け取って再起動し、MS 16.9 になる。業務時間なら、先に予定を「次の window」にしてからつなぐ。

**再発防止**：予定を入れる前に、Overview で機器がオンラインかを見る。

### 232-4 支店のスイッチが Beta の版になっていた

**原因**：「いちばん新しい版」の MS 17.1.3 は Release type が Beta。

**確かめ方**：Overview の Osaka-Branch・Switch（MS）が MS 17.1.3（Beta）。Rollbacks に MS 15.21.1 → MS 17.1.3（おとといあげた）。

**直し方**：Rollbacks で Reason を Wrong version、Description に「Beta だった」、時刻を選んで Rollback。BR-MS が再起動して MS 15.21.1 に戻る。そのあと、あげるなら Stable の MS 16.9 を選ぶ。

**再発防止**：Schedule Upgrades では版の番号だけでなく Release type を見る。本番は Stable だけ、と手順書に書く。

### 232-5 支店のスイッチを前の版に戻せない

**原因**：MS 17.1.3 にあげてから 14 日を過ぎている（2026-12-06 にあげた）。Rollback は 14 日以内だけ。

**確かめ方**：Rollbacks に「14 日を過ぎたので Rollback はできません」。

**直し方**：（シミュレーター）Schedule Upgrades で Switch（MS）の Stable の版（MS 16.9）を選んで予定を入れる。前の版（MS 15.21.1）より新しい Stable にするのがよい。実機で古い版を選べるかは、そのときのダッシュボードの一覧で確かめる（要確認）。

**再発防止**：あげたら、14 日以内に様子を見て、戻すかどうかを決める。
