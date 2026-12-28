# 監視の手順（お題 208）

監視の設定は、サーバーの土台（アドレス・時刻・firewalld・ログ）を CLI で入れてから、NNMi と JP1/IM の画面（GUI）で入れます。

## お題 208 運用監視の組み込み

対象のパラシ：「お題208\_運用監視の組み込み\_NetFlowコレクター」、「お題208\_運用監視の組み込み\_JP1\_NNMi」、「お題208\_運用監視の組み込み\_JP1\_IM」。サーバー部分（アドレス・時刻・firewalld・ログの設定）は CLI、NNMi と JP1/IM の画面は GUI で入れます。ルーターとスイッチの SNMP・syslog・NetFlow（IOS）は対象外です。

### 作業の順番

1. **3 台のアドレス**（可変\_基本・可変\_ネットワーク・共通設定の基本）
   - 対象：NFC1・NNMI1・JP1IM1
   - IP アドレス／マスク（NFC1・NNMI1・JP1IM1）：`nmcli connection modify eth0 ipv4.addresses ＜IP＞/＜プレフィックス長＞ ipv4.method manual`（マスク 255.255.255.0 はプレフィックス長 24）
   - デフォルトゲートウェイ（NFC1・NNMI1・JP1IM1）：`nmcli connection modify eth0 ipv4.gateway ＜GW＞`
   - 反映：`nmcli connection up eth0`
   - ポイント：アドレスは nmcli で入れる（接続の設定ファイルに保存され、再起動しても残る）。ホスト名・タイムゾーンはテンプレートで済んでいる
2. **時刻（chrony）**（可変\_設定ファイルの /etc/chrony.conf）
   - 対象：NFC1・NNMI1・JP1IM1
   - `/etc/chrony.conf`（NFC1・NNMI1・JP1IM1）：変更（差分）：「削除：」の行を消し「追加：」の行を足す（ほかの行はそのまま）。反映 `systemctl restart chronyd`。確認 `chronyc sources`（^\* が付けば同期）
   - ポイント：ログの時刻を合わせるため、ほかの設定より先に合わせておく
3. **firewalld（受ける通信の許可）**（可変\_firewalld・共通設定の firewalld）
   - 対象：NFC1・NNMI1・JP1IM1
   - 許可を追加（--permanent）（NNMI1・JP1IM1）：`firewall-cmd --permanent --add-service=＜名前＞`。「5201/tcp」のようなポートは `--add-port=＜ポート/プロトコル＞`
   - 反映：`firewall-cmd --reload`（確認 `firewall-cmd --list-all`）
   - ポイント：NNMI1 は SNMP トラップ（snmptrap）、JP1IM1 は syslog と、NNMi からの JP1 イベント（20098/tcp）を受ける
4. **JP1IM1：機器の syslog を受ける**（可変\_設定ファイル）
   - 対象：JP1IM1
   - `/etc/rsyslog.d/network.conf`（JP1IM1）：新規：新しく作る（シートの「内容」をそのまま書く）。検査 `rsyslogd -N1`。反映 `systemctl restart rsyslog`
   - ポイント：受けたログは /var/log/network.log にまとめ、次の手順でログファイルトラップが読む
5. **JP1IM1：JP1/Base のログファイルトラップ**（可変\_JP1・Base ログファイルトラップ・可変\_設定ファイル）
   - 対象：JP1IM1
   - 最初に：`mkdir -p /etc/opt/jp1base/conf`（監視するログファイルがまだなければ `touch ＜監視ファイル＞`）
   - `/etc/opt/jp1base/conf/logtrap_network.conf`（JP1IM1）：新規：新しく作る（シートの「内容」をそのまま書く）。反映 `jevlogstart -f ＜ファイル＞ ＜監視するログ＞`。確認 `jevlogstat`
   - ポイント：syslog の中から、決まった文字列の行だけを JP1 イベントにする。ACTDEF の 1 行が「この文字列を含む行 → この重大度・イベント ID」の対応
6. **NNMi コンソール（GUI）**（「可変\_JP1・NNMi」）
   - 画面：NNMI1 をダブルクリック → NNMi コンソール（system / system でログイン）
   - 通信の設定（コミュニティ）：設定 → 通信の設定：既定の public を削除し、コミュニティ文字列を追加
   - 検出シード：設定 → 検出の設定：シードに値（ホスト名か IP アドレス）を追加
   - 自動検出：同じ画面で自動検出を有効にし、範囲を入れる
   - ポーリング間隔：設定 → モニタリングの設定：状態のポーリング間隔
   - JP1 イベント転送：設定 → JP1 イベント転送：「転送する」にチェック、転送先（JP1/IM のアドレス）、送る重大度、解決済みの同期 → 保存
   - 監視するノード（検出結果）：入れるものではなく結果。検出のあと、ノードの一覧にこの機器が並ぶ
   - 確認：トポロジマップに機器とつながりが出て、正常域でないノードがない
   - ポイント：コミュニティは public をやめ、推測されにくい読み取り専用の値にする（機器側の SNMP の ACL で NNMi からだけ許可）。シードは 1 台から始め、自動検出の範囲は社内のアドレスだけにする
7. **JP1/IM - View の自動アクション（GUI）**（「可変\_JP1・IM 自動アクション」）
   - 画面：JP1IM1 をダブルクリック → JP1/IM - View（jp1admin / jp1admin でログイン）→ 自動アクションのタブ
   - 入れ方：1 行＝1 つ。名前に項目名、条件（重大度など）とコマンドを値のとおりに入れて追加
   - ポイント：条件は絞る（すべてのイベントで動かすと、障害のときにコマンドが大量に走る）
8. **NetFlow コレクター（NFC1）を確かめる**（「お題208\_…\_NetFlowコレクター」）
   - 入れ方：nfcapd の起動と 9995/udp の許可はパレットの NetFlow で済んでいる。アドレスと時刻（上の手順）だけ入れる
   - 確認：機器から NetFlow を送ったあと、`nfdump -R /var/cache/nfdump -s srcip/bytes` に送信元が並ぶ

### 確認

- NNMi のトポロジマップに 5 台が出る
- 機器のインターフェースを shutdown → NNMi にインシデント → JP1/IM - View に転送されたイベントが出る
- ログファイルトラップの行（%LINK-3-UPDOWN など）が JP1/IM のイベントになり、自動アクションが動く（`jevlogstat` で監視中）
- お題集のお題 208 の確認項目
