## 変更作業の計画と切り戻し

現場の変更作業は、作業の前に計画を書いて確認してもらってから入れます。お題の「変更課題」も、手を動かす前に次の項目で計画を書いてから進めます。書いたら、解答例の手順と比べます。

| 項目 | 書くこと |
| --- | --- |
| 件名・目的 | 何のために、何を変えるか（1 行） |
| 対象と影響範囲 | 変える機器と設定。止まる・変わる通信と、影響がない範囲。利用者への連絡が要るか |
| 事前の確認 | 作業の前の状態を記録するコマンドと結果（あとで比べる手本、戻すときの手本になる）。show running-config も残す |
| 作業手順 | 入れるコマンドを、機器ごと・順番どおりに。途中で確かめるところ。保存（write memory・commit）をどこでするか |
| 作業後の確認 | 何がどうなっていれば成功か（コマンドと期待する結果）。変えていないところが変わっていないことも |
| 切り戻しの判断 | どうなったら戻すか（例：確認の項目が 1 つでも NG、決めた作業時間を過ぎた） |
| 切り戻し手順 | 元に戻すコマンド（no で消す・前の値を入れ直す）と、戻したあとの確認 |
| 連絡・記録 | 作業の開始と終了の連絡先、作業記録に残すこと |

書くときのコツ

- 事前の確認と作業後の確認は、同じコマンドにする（前と後を並べて比べられる）
- 切り戻し手順も、作業手順と同じくらい具体的に書く（「元に戻す」ではなく、コマンドで）
- 冗長な構成では片側ずつ変え、片側を確かめてからもう片側に進む
- 「足す」作業で、ほかの設定を消さないか確かめる（トランクの allowed vlan に add を付け忘れる、など）

記入例 1（お題 1 の変更課題：総務部の VLAN 30 を作る）

| 項目 | 記入例 |
| --- | --- |
| 件名・目的 | 総務部の席を作るため、VLAN 30（GA、10.1.30.0/24）を追加し、1 階の PC1 を VLAN 30 に移す |
| 対象と影響範囲 | HQ-CORE1・HQ-CORE2・HQ-ACC1。トランクへの VLAN の追加と SVI の追加だけで、ほかの VLAN の通信は止めない。PC1 はアクセス VLAN を変える間だけ切れる。HQ-ACC2 は変えない |
| 事前の確認 | 3 台で show interfaces trunk・show spanning-tree summary・show standby brief・show ip dhcp pool の結果と show running-config を保存。PC1 の ipconfig（今は VLAN 10 のアドレス） |
| 作業手順 | ① HQ-CORE1：vlan 30 → Po1 と Gi1/0/3-4 に switchport trunk allowed vlan add 30 → STP の priority → DHCP（除外とプール）→ interface Vlan30（HSRP・ACL）② HQ-CORE2：同じ（STP の priority と DHCP の範囲だけ違う）③ HQ-ACC1：vlan 30 → 上りに add 30 → DHCP スヌーピングと DAI に 30 → 最後に Fa0/1 を VLAN 30 ④ 確かめてから 3 台で write memory |
| 作業後の確認 | 事前と同じコマンドで、トランクに 30 が増え、ほかの VLAN が減っていない。show standby brief で Vl30 は CORE1 が Active。PC1 に 10.1.30.11 以降が付き、SRV1 へ ping が通り、ADM1 へは通らない。HQ-WAN の経路表に 10.1.30.0/24 |
| 切り戻しの判断 | ほかの VLAN の通信が 1 つでも止まったとき（トランクの許可 VLAN が減った）、または 30 分で確認が終わらないとき |
| 切り戻し手順 | HQ-ACC1：Fa0/1 を switchport access vlan 10 に戻し、上りから switchport trunk allowed vlan remove 30。コア 2 台：no interface Vlan30・no ip dhcp pool VLAN30・除外の行を no・トランクから remove 30・no vlan 30。事前と同じコマンドで元に戻ったことを確かめる |
| 連絡・記録 | 開始と終了を運用担当に連絡。PC1 の利用者に切り替えの時刻を伝える。入れたコマンドと確認の結果を作業記録に残す |

記入例 2（お題 12 の変更課題：Web 会議の通信も MPLS を優先する）

| 項目 | 記入例 |
| --- | --- |
| 件名・目的 | Web 会議（DSCP 34）の通信も、音声と同じように MPLS のトンネルを優先して通す |
| 対象と影響範囲 | Manager の Centralized Policy（Application Aware Routing）。ポリシーは全部のエッジに配られるので、全拠点の DSCP 34 の通り道が変わる。音声（DSCP 46）とそのほかの通信は変わらない |
| 事前の確認 | OSA-ED1 で show sdwan policy from-vsmart と、show sdwan policy service-path（dscp 34・46・0 の 3 通り）の結果を保存。Manager のポリシーの今の内容を控える |
| 作業手順 | Configuration → Policies → MINATO-POLICY の Application Aware Routing に、VPN List 10・Match DSCP 34・Preferred Color mpls のルールを足す → 保存 → Activate |
| 作業後の確認 | 事前と同じコマンドで、dscp 34 の Local Color が mpls になる。dscp 46 は mpls のまま、dscp 0 は変わらない |
| 切り戻しの判断 | 音声（DSCP 46）の通り道が変わったとき、Activate できないとき、エッジにポリシーが届かないとき |
| 切り戻し手順 | 足したルールを消して保存 → Activate。事前と同じコマンドで元に戻ったことを確かめる |
| 連絡・記録 | 全拠点に効く変更なので、作業の時間帯を各拠点に知らせる。Manager の Audit Log と確認の結果を作業記録に残す |
