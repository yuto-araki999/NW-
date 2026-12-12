# 統合サンドボックス コード一式

統合サンドボックスを作ったコードです。このフォルダは「ネットワーク サンドボックスとお題集」のチャットが、変更のたびに `ネットワーク サンドボックスのソース/tools/sync_repo.py` で更新します（ソースはミラー、ビルド済みの HTML は公開中の版をそのまま置く）。

## 中身

| フォルダ | 中身 |
| --- | --- |
| ネットワーク サンドボックスのソース | 「ネットワーク」タブ（ネットワーク サンドボックス）のソース・ビルド・テスト・文書の生成スクリプト一式（344 ファイル） |
| 統合サンドボックス（ビルド済みの HTML） | 公開中の版の 5 本。index.html（入口とネットワーク）、lab.html（ACI・SD-WAN・SD-Access の構築ラボ）、srv.html（サーバー）、aws.html（AWS）、jp1.html（JP1） |

lab.html・srv.html・aws.html・jp1.html と、index.html の入口の部分（タブの切り替えやクラウド保存）は、別のチャットで 1 ファイルの HTML として作られたものです。分けたソースはなく、HTML の中の JavaScript と CSS がそのままコードです。

## ネットワーク サンドボックスの作り

ブラウザだけで動く 1 ファイルの HTML です。作業環境が 2026-11-15 にリセットされたとき、それまでのモジュールのソースが失われたので、公開していた V38 をそのまま土台（`base_v38.html`）にして、その後の機能をモジュールとして差し込む方式にしました。

- `build.py`：`base_v38.html` に、`ENGINE` のモジュール（エンジン・CLI）と `GUI` のモジュール（画面・テンプレート・障害対応）を差し込み、`PATCHES`（完全一致で 1 回だけの置き換え）で既存の部分を直して、`sandbox.html`（公開用）と `sandbox_test.html`（テスト用のフックつき）を作ります。
- `add_*.js`：分野ごとのモジュールです。おもな接頭辞は次のとおりです。
  - `add_sv*`・`add_win*`：Linux・Windows サーバー
  - `add_aws*`：AWS（エンジン・aws コマンド・コンソール）
  - `add_az*`：Azure（エンジン・az コマンド・ポータル）
  - `add_jp1*`：JP1
  - `add_wlc*`：無線 LAN
  - `add_f5*`・`add_pan*`：BIG-IP・Palo Alto
  - `add_py*`・`add_yang.js`・`add_ans_res.js`・`add_git.js`・`add_c9k_ver.js`：自動化（Python・RESTCONF/NETCONF・Ansible・Git）
  - `add_odai_tpl_*`：お題のテンプレート（配置のみ・初期状態）
  - `add_tshoot_*`：障害対応のお題のテンプレート
- `test_hook.js`：テスト用のビルドだけに入るフック（`__T.tpl` でテンプレートを開く、`__T.run` でコンソールにコマンドを打つ など）

### ビルド

```
python3 build.py
```

`sandbox.html` と `sandbox_test.html` ができます。

### テスト

Python の Playwright と Chromium が必要です。`harness.py` がテスト用のビルドをブラウザで開いて操作します。

- `t_smoke.py`：全テンプレート（546 件）が開いて、基本のコマンドが通るか
- `t_compat.py`：前の版で保存した構成が開けるか（`old_test.html` は前の版のビルドで、このテストに使います）
- `run_answers_*.py`＋`answers_*.py`：お題の解答例を最初から最後まで流す（結果は `out/` にスナップショットとして保存）
- `ts_*.py`・`test_tshoot_*.py`：障害対応の申告ごとに「症状が出る → 直る → 確認が通る」を確かめる
- `shiken/ft/ft_*.py`：故障試験（機器・回線・サービスを止めて、戻す）

### 統合サンドボックスへの載せ替え

- `tools/make_integrated.py <統合サンドボックスの今の index.html> <出力>`：今の index.html の入口の部分と、ほかのタブの設定を残したまま、ネットワークの部分だけを新しい `sandbox.html` に入れ替えます。
- `tools/integ_check.py <index.html>`：統合サンドボックスで、ネットワーク サンドボックスと違うところ（別のチャットの変更）を一覧にします。公開の前に、相手の変更が増えていないかを確かめるのに使います。

### 文書の生成

- `gen_answer_md_*.py`：解答例の Markdown（解答のスクリプトと、流した結果から作る）
- `gen_parashi*.py`・`dump_init*.py`：パラメータシート（Excel）。解答どおりに組んだサンドボックスの状態から作る
- `gen_drawio.py`：構成図（draw.io）
- `mkpdf_md.py`：Markdown から PDF
- `shiken/parse_odai.py`・`shiken/gen_shiken.py`・`shiken/gen_tabs.py`：お題集から試験項目一覧（Excel）とお題集のタブを作る
- `docs/`：お題集・解答例・手順書・機器ガイドの Markdown の元
- `PROGRESS.md`：作業メモ（分野ごとの設計・調べたこと・直したこと・確認したテスト）

### 入っていないもの

- 生成物（`out/` の下のスナップショット・PDF・Excel・構成図、`shiken/out/`）。成果物一式の zip に入っています。
- テストや生成に使う Python のパッケージ（playwright・openpyxl など）。

コードの中にある秘密鍵らしい文字列（`BEGIN OPENSSH PRIVATE KEY` など）は、シミュレーターがラボの中で作る見せかけの値で、本物の鍵ではありません。パスワードもすべてラボ用の架空の値です。
