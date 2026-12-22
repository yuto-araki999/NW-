# サーバー・AWS・JP1・Windows Server 学習教材のコード一式

この会話で作った成果物を作り直すためのコードです。

| 作るもの | フォルダー | 使う言語 | 出力先 |
|---|---|---|---|
| 構築サンドボックス（4 つ） | `sandbox-server/`・`sandbox-aws/`・`sandbox-jp1/`・`sandbox-windows/` | JavaScript（Node.js でビルド） | 各フォルダーの `index.html` |
| 解説資料（PowerPoint 19 本） | `decks/` | JavaScript（pptxgenjs） | `out/` |
| 構築手順書・パラメータシート（Excel 6 ファイル） | `excel/` | Python（openpyxl） | `out/` |

ここにあるコードから作り直すと、お渡しした成果物と同じ内容になることを確かめています。

- サンドボックスの `index.html`：お渡ししたものとバイト単位で同じ
- 資料：スライドの中身は同じ（毎回変わる内部の ID と作成日時だけが違う）
- Excel：全シートの全セルの値が同じ

---

## 1. 必要なもの

| もの | 版（確認した版） | 何に使うか |
|---|---|---|
| Node.js | 18 以上（22） | サンドボックスのビルド、資料の作成、テスト |
| Python | 3.10 以上（3.13） | Excel の作成 |
| npm のパッケージ | `package.json` のとおり | 資料の作成（pptxgenjs・react・react-icons・sharp） |
| pip のパッケージ | `requirements.txt` のとおり | openpyxl（必須）、Pillow・Playwright（確認用だけ） |
| LibreOffice | 任意（24.2） | 資料を画像にして見た目を確かめるとき（`decks/render.sh`）だけ |

```bash
npm install
pip install -r requirements.txt
```

Windows では `python3` を `python` に読み替えてください。

---

## 2. 作り方

まとめて作る場合（このフォルダーで実行）：

```bash
npm run build           # 全部
npm run build:sandbox   # サンドボックス 4 つ → sandbox-*/index.html
npm run build:decks     # 資料 18 本 → out/
npm run build:excel     # Excel 6 ファイル → out/
```

### 2-1. サンドボックス

```bash
cd sandbox-jp1
node build.js           # → index.html（1 ファイルで完結。ダブルクリックでブラウザが開く）
```

`build.js` は、`src/index.tpl.html`（ひな形）に `src/*.css` と `js/` の番号順のファイルをはめ込んで、1 つの HTML にします。

### 2-2. 解説資料（PowerPoint）

```bash
node decks/build.js p1 p2 p3     # 作りたい資料の ID を並べる
```

| ID | 資料 |
|---|---|
| p1〜p3 | 物理サーバー①〜③ |
| v1〜v3 | 仮想サーバー①〜③ |
| a1〜a4 | AWS①〜④ |
| j1〜j4 | JP1①〜④ |
| w1〜w4 | Windows Server①〜④（AD・ドメイン・OU・グループ ポリシー） |
| w5 | Windows Server⑤（AD 以外の役割：DFS・FSRM・シャドウ コピー・印刷・WSUS・AD CS・IIS・Hyper-V・DHCP フェールオーバー・RDP・NPS・UPN） |

出力先は `out/` です。変えるときは環境変数 `OUT_DIR` を指定します。

各資料には、章の終わりに**確認問題**（3 問・3 択）と答えのページが、最後に**出典・参考資料**（URL・対象の版・確認した日）のページが自動で入ります。

- 文字の大きさはスマホでも読めるように **14pt 以上**にそろえています（`MIN_FONT=14`。環境変数で変えられます）。
- `REPORT=1` を付けると、文字が枠からはみ出しそうな場所を一覧にし、`out/fit-report.json` にも書き出します。

```bash
REPORT=1 node decks/build.js a1     # はみ出しの見込みを確かめる
```

### 2-3. 構築手順書・パラメータシート（Excel）

```bash
python3 excel/gen.py jp1    # JP1 編
python3 excel/gen.py aws    # AWS 編
python3 excel/gen.py srv    # サーバー編
```

- 手順書の「作業一覧」と表紙の進捗は数式で計算しています。Excel で開けば自動で計算されます。
- 実行すると、パラメータシートの ID と手順の対応を確かめた結果を表示します。
  - 手順から参照されているのに、パラメータシートにない ID
  - パラメータシートにあるのに、どの手順からも参照されていない ID
- 同時に、手順のコマンドを書き出した `excel/jp1_tests.json`・`excel/srv_tests.json` を作ります。次の 2-4 のテストで使います。

---

## 3. テスト

### 3-1. サンドボックスのテスト（Node.js、ブラウザ不要）

```bash
npm test                              # 4 つのサンドボックスの全ミッションを、解答例で最後まで解けるか
cd sandbox-windows && node test/core.js each   # Windows Server 編：ミッションを 1 つずつ、最初の状態から解けるか
echo '[["DC01","hostname"]]' | node sandbox-windows/test/try.js   # 好きなコマンドを流して出力を見る（開発用）
cd sandbox-jp1 && node test/edge.js   # そのほかのテスト（各フォルダーで実行）
```

### 3-2. 手順書のコマンドを、サンドボックスで流すテスト

```bash
python3 excel/gen.py jp1 && node excel/test_jp1.js   # JP1 編の手順のコマンドを順に実行
python3 excel/gen.py srv && node excel/test_srv.js   # サーバー編
node excel/test_srv2.js                              # サーバー編の対話型の手順（mysql・su・sudo）
node excel/test_aws.js                               # AWS 編の EC2 の中で打つコマンド
```

### 3-3. 画面のテスト（Playwright）

```bash
cd sandbox-server
python3 -m playwright install chromium   # 最初の 1 回だけ
python3 test/ui1.py                      # 画面を操作して確かめ、test/ にスクリーンショットを保存
```

---

## 4. フォルダーの中身

```
コード一式/
├─ README.md            このファイル
├─ package.json         npm のパッケージとコマンド
├─ requirements.txt     pip のパッケージ
├─ sandbox-server/      サーバー構築サンドボックス
│   ├─ build.js
│   ├─ src/             ひな形の HTML と CSS
│   ├─ js/              本体（番号順に連結される）
│   │   01-core       共通の部品とラボの定義
│   │   02-linux      Linux マシンのモデル（ファイル・ユーザー・NW・サービス・ストレージ）
│   │   03-shell      シェル（コマンドの解釈と実行）
│   │   04-shell2     シェルの続き（NW・FW・SELinux・ストレージ・エディタ）
│   │   05-sql        MariaDB（mysql クライアントと簡易 SQL エンジン）
│   │   06-lab        ラボ全体の状態（物理・仮想）
│   │   07-missions   ミッション（目標の自動判定・ヒント・解答例）
│   │   08-ui-lab     物理ラボ・仮想ラボの画面（BMC・BIOS・RAID・ESXi など）
│   │   09-app        画面全体（ミッション・ターミナル・保存）
│   └─ test/            テスト（*.js は Node.js、ui*.py は Playwright）
├─ sandbox-aws/         AWS 構築サンドボックス
│   └─ js/              01〜05 は共通の Linux・シェル・SQL
│                       06-aws（AWS の状態と通信の判定）、07-ec2linux、08-awscli、
│                       09-ops（コンソール操作）、10-missions、11-console、12-panes、13-app
├─ sandbox-jp1/         JP1 構築サンドボックス
│   └─ js/              01〜05 は共通の Linux・シェル・SQL
│                       06-lab、07-base（JP1/Base）、08-ajs（AJS3）、09-im（IM3）、10-pfm（PFM）、
│                       11-nnmi（NNMi）、12-gui-pc（運用 PC と View）、13-missions、
│                       14-gui-web（ブラウザの画面）、15-app
├─ sandbox-windows/     Windows Server 構築サンドボックス（AD・DNS・DHCP・OU・GPO・ファイル サーバーと AD 以外の役割。48 ミッション）
│   └─ js/              01-core（ラボの定義）、02-state（サーバー・PC・AD・DNS・DHCP・時間）、
│                       03-gpo（グループ ポリシーの適用の順番・サインイン・共有・LAPS）、
│                       04-ps（PowerShell の字句・パラメーター・パイプライン・表示・エラー）、
│                       05-cmd-sys・06-cmd-ad・07-cmd-gp（コマンド）、
│                       07-cmd-roles（DFS・FSRM・シャドウ コピー・印刷・WSUS・AD CS・IIS・Hyper-V・
│                       DHCP フェールオーバー・RDP・NPS と 802.1X・UPN）、08-missions、
│                       09-gui-tools（AD ユーザーとコンピューター・GPMC・DNS・DHCP の画面）、
│                       09-gui-tools2（ファイル サーバー・WSUS・証明機関・NPS・Hyper-V の画面）、
│                       10-gui-pc（社員の PC の画面と構成図）、
│                       10-gui-pc2（PC の印刷・ネットワーク・リモート デスクトップ・ブラウザー・
│                       Windows Update・以前のバージョン）、11-app
│                       test/ に core.js・try.js・browser.js・browser2.js（J〜M の画面の確認）
├─ decks/               解説資料（PowerPoint）
│   ├─ build.js         資料の ID → ファイル名・タイトルの対応と、作成の入口
│   ├─ lib.js           共通のスライド部品（表紙・章扉・カード・表・図・コード・確認問題・出典など）
│   ├─ fit.js           文字が枠に入るかの見積もり（英数字の幅は Noto Sans CJK JP の実測値）
│   ├─ quiz/<ID>.js     章末の確認問題（章ごとに 3 問。正解・ほかの選択肢・解説）
│   ├─ sources.js       出典・参考資料の一覧（資料ごと。URL・対象の版・確認した日）
│   ├─ common.js        サーバー編の共通スライド（シリーズの一覧など）
│   ├─ aws-common.js・aws-draw.js   AWS 編の共通スライドと構成図の部品
│   ├─ jp1-common.js・jp1-draw.js   JP1 編の共通スライドと構成図の部品
│   ├─ win-common.js・win-draw.js   Windows Server 編の共通スライドと構成図の部品
│   ├─ p1〜p3.js・v1〜v3.js・a1〜a4.js・j1〜j4.js・w1〜w5.js   各資料の中身
│   ├─ test.js          部品の見本を作る確認用
│   ├─ render.sh・pick.py   資料を画像にして見た目を確かめる補助（LibreOffice と Pillow を使う）
│   ├─ vendor/          テーマの色を pptx に書き込む補助（apply_theme.js、Apache License 2.0）
│   └─ old-patches/     作成の途中で一度だけ使った修正スクリプト（適用済み。再実行は不要）
└─ excel/               構築手順書・パラメータシート（Excel）
    ├─ gen.py           作成の入口（手順の番号付け、パラメータとの突き合わせ、テスト用の書き出し）
    ├─ xlgen.py         Excel の共通部品（表紙・作業一覧・手順のシート・パラメータのシート・書式）
    ├─ jp1_spec.py・aws_spec.py・srv_spec.py   各シリーズの手順と設定値（中身はここを直す）
    └─ test_*.js        手順のコマンドをサンドボックスで流すテスト
```

---

## 5. 直したいとき

| 直したいもの | 直すファイル | 直したあと |
|---|---|---|
| サンドボックスのミッション | `sandbox-*/js/*-missions.js` | `node build.js` → `node test/core.js` |
| サンドボックスの画面の見た目 | `sandbox-*/src/*.css` | `node build.js` |
| 資料の中身 | `decks/<ID>.js` | `node decks/build.js <ID>` |
| 章末の確認問題 | `decks/quiz/<ID>.js` | `node decks/build.js <ID>` |
| 出典・参考資料 | `decks/sources.js` | `node decks/build.js <ID>` |
| 手順書の手順・パラメータの値 | `excel/*_spec.py` | `python3 excel/gen.py <jp1/aws/srv>` |
| Excel の書式・列 | `excel/xlgen.py` | 3 つとも作り直す |

## 6. 注意

- サンドボックスは、表示フォント（IBM Plex Sans JP・JetBrains Mono）を Google Fonts から読み込みます。ネットにつながっていないと標準のフォントで表示されますが、動きは変わりません。
- `decks/vendor/apply_theme.js` は Anthropic の pptx スキルに含まれるファイルです。Apache License 2.0 で配布されているもので、ライセンス文を `decks/vendor/LICENSE-apply_theme.txt` に同梱しています。
- パスワードなどの値は演習用です（パラメータシートと同じ）。
- Windows Server 構築サンドボックスの PowerShell・管理ツールの画面は学習用の再現です。コマンドの名前・パラメーター・エラーの考え方は本物に合わせていますが、出力の細部は本物と違うことがあります。
