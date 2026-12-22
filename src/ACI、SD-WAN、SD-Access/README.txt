==========================================================
 ソースコード一式(Cisco ACI / SD-WAN / SD-Access / 無線 LAN の資料と構築ラボ)
 作成日:2026年12月12日(12/23 に無線 LAN を追加)
==========================================================

「Cisco学習_成果物一式_2026-12-12.zip」の資料・Excel・サンドボックスを作ったコードです。
残っているものはすべて入れていますが、一部に「最終版と違う」「足りないので動かない」ものがあります
(→ 4. 残っていないもの・最終版と違うもの)。

----------------------------------------------------------
1. フォルダの中身
----------------------------------------------------------
01_スライド/            資料①②③(PowerPoint)を作るスクリプト(Node.js + pptxgenjs)
  ACI/                  lib.js(共通部品)、deck1〜3.js、smoke.js(lib.js の使い方の例)、grid.py
  SD-WAN/               deck1〜3.js、params_SD-WAN構築ラボ.md(ラボ・資料で共通の値)
  SD-Access/            lib.js、sdacom.js(SD-Access 用の部品)、
                        deck1.js(①の本体)+ deck1a.js・deck1b.js(①の中身)、②③も同じ構成、grid.py
  無線LAN/              lib.js(色だけ変えた SD-Access の lib.js)、wlcom.js(無線用の部品:構成図・確認問題・出典)、
                        deck1〜3.js + deck1a〜3b.js、quiz1〜3.js(確認問題。choices の先頭が正解)、
                        render.sh(PDF と一覧の画像)、params_無線LAN構築ラボ.md(ラボ・資料・Excel で共通の値)
                        ※ 無線 LAN はレビューの決めごと(文字の大きさ・確認問題・出典)を最初から入れて作っている

02_Excel/               詳細手順書・パラメータシート(Python + openpyxl)
  xlfw.py               共通の仕組み(表紙・凡例・表・自動チェック・シート間の参照)
  aci_build_xlsx.py     ACI パラメータシート
  aci_proc.py           ACI 詳細手順書
  sdwan_param.py        SD-WAN パラメータシート
  sdwan_proc.py         SD-WAN 詳細手順書
  sda_param.py          SD-Access パラメータシート
  sda_proc.py           SD-Access 詳細手順書
  wlan_param.py         無線 LAN パラメータシート
  wlan_proc.py          無線 LAN 詳細手順書

03_構築手順書PDF/
  SD-Access/            build_manual.py(手順書の HTML を作る)、pdf.js(HTML → PDF)、
                        shots/(ラボの画面の画像)、dump.json(手順書に載せた show コマンドの出力)
  無線LAN/              build_manual.py・pdf.js・shots/・dump.json(作り方は SD-Access と同じ。
                        画像と出力は 04_サンドボックス/無線LAN/test の t_shots.js・t_dump.js で集める)

04_サンドボックス/
  build_u2.py           統合サンドボックス(index.html・lab.html ほか)を組み立てる ← いま使っているもの
  build_unified.py      統合サンドボックスの最初の版(1 ファイル版。参考)
  make_orig.py          ネットワーク サンドボックスから、このチャットの ACI・SD-WAN ラボを取り除く
  mkhook.py             テスト用に、サンドボックスの中身を外から操作できるようにする
  元のサンドボックス/    組み立ての材料(2026/12/05 時点のコピー)
    net_orig.html       ネットワーク サンドボックス(ACI・SD-WAN ラボなし)→ 統合の index.html の元
    net_df3d.html       ネットワーク サンドボックス(ACI・SD-WAN ラボあり)→ 統合の lab.html の元
    srv.html / aws.html / jp1.html   サーバー・AWS・JP1 のサンドボックス(そのまま使う)
  ラボのソース/
    aci_lab_src.js      ACI 構築ラボ(net_df3d.html に入っている部分を取り出したもの)
    aci_patches.py      ACI 構築ラボのために ACI の処理を直すパッチ
    sdwl_src.js         SD-WAN 構築ラボ(net_df3d.html に入っている部分を取り出したもの)
    sda_model.js        SD-Access の土台(機器・ISE・LISP/VXLAN/SGACL)※ net_df3d.html に入っているものの抜き出し
    sda_gui.js          SD-Access の土台の画面(Catalyst Center・ISE の GUI)※ 同上
    sdal_isis.js        IS-IS(アンダーレイ)のシミュレーション ← SD-Access 構築ラボで追加
    sdal_lab.js         SD-Access 構築ラボ本体(LAN Automation・進み具合・テンプレート)← 同上
    params_SD-Access構築ラボ.md   SD-Access のラボ・資料・Excel で共通の値
  テスト/
    統合サンドボックス/  統合サンドボックスの表示・タブ・保存の確認(Playwright)
    SD-Access/          build_test.py(テスト用のページを作る)、t_lab.js(Phase 1〜9 を最後まで実行)、
                        t_shots.js(手順書の画面の画像を撮る)、t_dump.js(show コマンドの出力を集める)など
  無線LAN/              無線 LAN 構築ラボ(統合サンドボックスの「無線 LAN」タブ = wlan.html)。2026-12-22 追加
    build_wlan.py       ネットワーク サンドボックスのソース(src/統合サンドボックス/ネットワーク サンドボックスのソース、
                        12/22 時点 = コミット a08bb14 のもの)を build.py で作り、ラボのモードにして src/ の 3 つを差し込む
                        使い方:python3 build_wlan.py <ネットワーク サンドボックスのソースのフォルダ>
                        → out/wlan.html(公開用)と test/wlan_test.html(テスト用)
    src/wlab_ha.js      HA SSO(RMI・chassis の番号と優先度・Active / Standby・切りかえ・show chassis / redundancy)
    src/wlab_web.js     ローカル Web 認証(パラメータマップ・ゲストのアカウント・Webauth Pending・ログイン画面)
    src/wlab_lab.js     進み具合(12 項目)・テンプレート「無線 LAN 構築ラボ(一から)」・WLC の画面
    out/wlan.html       2026-12-22 に公開した wlan.html と同じもの(sha256 2f04e4ff…)
    test/               t0.js(読み込み)、t_lab.js(Phase 1〜3)、t_lab2.js(Phase 4〜10)、
                        t_dump.js(手順書の show の出力)、t_shots.js(手順書の画像)、t_pane.js(右パネルの画像)
                        ※ ネットワーク サンドボックスのソースが変わると、差し込む場所が見つからずに止まることがある
                          (build_wlan.py は差し込む場所がちょうど 1 か所あるかを確かめてから入れる)

05_レビュー対応/          資料①②③(9 本)にレビューの指摘を当てるスクリプト(2026-12-19 追加)
  apply_review.py       言い回しの修正・文字の大きさ・確認問題・出典のページを当てる(python-pptx)
  quizzes.js / sources.js / data.json   確認問題と出典のデータ
  gen_code_appendix.py  コード別紙(docs/01〜03・08 の *_コード別紙.md)を作る(12/23 に無線 LAN を追加)
  README.txt            何を直したか・使い方

----------------------------------------------------------
2. 必要なもの(作ったときのバージョン)
----------------------------------------------------------
 ・Node.js 22、pptxgenjs 4.0.1、react / react-dom 19.2、react-icons 5.7、sharp 0.35
 ・Python 3、openpyxl 3.1.5
 ・LibreOffice 24.2(Excel の数式の再計算、PowerPoint → PDF の変換)
 ・Playwright 1.63 + Chromium(テスト、画面の画像、構築手順書の PDF)
 ・フォント:スライドは Meiryo UI、構築手順書は Noto Sans CJK JP

 ※ 作業環境(Claude のクラウドの作業スペース)の外にあるものを 2 つ使っています。これらは入っていません。
   - スライドの lib.js が読み込む apply_theme.js(Claude の PowerPoint 用スキルの付属スクリプト)
   - Excel の数式を LibreOffice で再計算する recalc.py(Claude の Excel 用スキルの付属スクリプト)
   手元で動かすときは、lib.js の apply_theme の行を外す、Excel は Excel で開いて再計算する、で代わりになります。

----------------------------------------------------------
3. 作り方(だいたいの流れ)
----------------------------------------------------------
 ※ スクリプトの中のパスは作業環境の絶対パス(/home/claude/… など)のままです。
   自分の環境で動かすときは、読み込み先・保存先のパスを書き換えてください。

 【スライド】 node deck1.js(SD-Access は deck1.js が deck1a.js・deck1b.js を読み込む)
             → .pptx ができる → LibreOffice で PDF に変換
             grid.py は、PDF を画像にしたものを一覧にして見た目を確認するための道具です。
             スクリプトで作ったスライドは、レビュー対応の前の内容です。
             05_レビュー対応/apply_review.py を当てると、docs/01〜03 の PPTX と同じ形になります。
 【Excel】    python3 sda_param.py など → .xlsx ができる → 再計算して数式のエラーが 0 か確認
 【構築手順書】 (1) テスト/SD-Access で build_test.py を実行してテスト用ページを作る
              (2) t_shots.js で画面の画像を、t_dump.js で show コマンドの出力を集める
              (3) build_manual.py で HTML を作り、pdf.js で PDF にする
 【統合サンドボックス】 python3 build_u2.py → u2/ に index.html・lab.html・srv.html・aws.html・jp1.html
              → この 5 つをまとめて claude.ai のアーティファクトとして公開
 【無線 LAN】 04_サンドボックス/無線LAN/build_wlan.py → out/wlan.html を公開中の統合サンドボックスに足す
              (入口の index.html の KINDS に「無線 LAN」タブの 1 行を足してある)。
              資料は 01_スライド/無線LAN で node deck1.js〜deck3.js、コード別紙は 05_レビュー対応/gen_code_appendix.py

----------------------------------------------------------
4. 残っていないもの・最終版と違うもの
----------------------------------------------------------
 このチャットは長く、前半は別の作業環境で作ったため、次のものは手元に残っていませんでした。

 ・ACI 入門②③のスクリプトは途中の版です。
   最終版は ②69 枚・③77 枚ですが、このスクリプトから作ると ②63 枚・③68 枚になります。
   (①は最終版と同じ 60 枚になります)
 ・SD-WAN 入門①②③のスクリプトは、そのままでは動きません。
   SD-WAN 用に部品を足した lib.js(SD-WAN の機器の色分け、雲の図形など)が残っていないためです。
   動かして確かめられないため、中身が最終版と同じかどうかも確認できていません。
 ・ACI と SD-WAN の構築手順書(PDF)を作ったコードは残っていません。
 ・元のサンドボックス(net_orig.html・net_df3d.html ほか)は 2026/12/05 時点のコピーです。
   統合サンドボックスは 12/12 に別のチャットで更新されているため、ここから組み立て直すと
   「ネットワーク」タブは 12/05 時点の内容に戻ります(ACI・SD-WAN・SD-Access のタブは同じ)。
 ・ネットワーク・サーバー・AWS・JP1 のサンドボックス本体は、このチャットより前から別のチャットで作って
   いるものです。ここには組み立ての材料として入れています。

----------------------------------------------------------
5. その他
----------------------------------------------------------
 ・コードの中のパスワード(Lab#Admin2026 など)は、すべてラボ用の架空の値です。
 ・2026-12-19:レビュー対応(確認問題・出典・文字の大きさ・言い回しの修正)を追加しました(05_レビュー対応)。
 ・サンドボックスの中に出てくる SSH の鍵などの文字列も、シミュレーションで作る見せかけの値です。
