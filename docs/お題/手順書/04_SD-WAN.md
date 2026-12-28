# SD-WAN の手順（お題 127）

SD-WAN は「コントローラーを CLI で立ち上げる → Manager（GUI）でコントローラーとエッジを登録する → エッジを CLI で参加させる → Manager でポリシー」の順です。

## お題 127 SD-WAN で拠点 WAN を刷新

対象のパラシ：「お題127\_SD-WANで拠点WANを刷新\_SDWAN\_Manager」、「お題127\_SD-WANで拠点WANを刷新\_SDWAN\_Validator」、「お題127\_SD-WANで拠点WANを刷新\_SDWAN\_Controller」、「お題127\_SD-WANで拠点WANを刷新\_SDWANエッジ\_C8300」。コントローラーとエッジの最初の設定は CLI（Manager とつながるまでは GUI がない）、Manager の作業は GUI です。MPLS-PE・DC-CORE（IOS）は対象外です。

### 作業の順番

1. **コントローラー 4 台に最初のログイン**（各パラシの共通設定：admin パスワード）
   - 対象：MANAGER・VALIDATOR・CONTROLLER1・CONTROLLER2
   - 入れ方：コンソールで admin / admin でログイン → パスワードの変更を求められるので、admin パスワードを 2 回入れる
2. **コントローラーの system と VPN 0（CLI）**（可変\_基本・可変\_system・可変\_VPN・ルート・可変\_インターフェース、Controller は共通設定の system も）
   - 対象：MANAGER → VALIDATOR → CONTROLLER1・CONTROLLER2 の順
   - 入れ方：`config` で入り、シートの「コマンド・設定箇所」の階層どおりに入れて、最後に `commit and-quit`
   - `system` の下：host-name（ホスト名）・system-ip・site-id・organization-name・clock timezone・vbond（Validator のアドレス。VALIDATOR 自身は値の末尾に local）
   - `vpn 0` の下：「可変\_インターフェース」の VPN 0 の行を `interface ＜インターフェース＞` → `ip address ＜IP アドレス＞` → トンネルインターフェースが「あり」なら `tunnel-interface` の下に値の行（allow-service netconf、VALIDATOR は encapsulation ipsec も）→ `no shutdown`。続けて `ip route ＜VPN 0 のスタティックルート＞`
   - VPN 512（管理用）の DHCP は既定のまま
   - 確認：MANAGER で `show control connections`（vbond が up）、VALIDATOR で `show orchestrator connections`
   - ポイント：organization-name は全台で 1 文字も違わないこと（大文字・小文字も）。違うと証明書の確認で弾かれる。コントローラーの CLI は Manager とつながるまでの最低限だけにして、あとは Manager から管理する
3. **Manager の Settings（GUI）**（Manager の共通設定：分類「Settings」）
   - 画面：MANAGER を選んで「Manager の GUI を開く」→ admin でログイン → Administration → Settings
   - 入れ方：Organization Name と Validator（アドレスとポート）を入れて Save
4. **コントローラーを Manager に登録する（GUI）**（「可変\_コントローラー」（Manager））
   - 画面：Configuration → Devices → Controllers
   - 入れ方：1 行＝1 台。種類（Validator／Controller）、管理する IP アドレス、ユーザーとパスワードを入れて Add。証明書は自動でインストールされる（「証明書」の列がインストール済みになる）
   - 確認：Monitor → Overview で Validator・Controller が全部 up、Manager も Up
5. **WAN Edge リスト（参加してよいエッジ）**（「可変\_WAN\_Edge\_リスト」（Manager））
   - 画面：Configuration → Devices → WAN Edge List
   - 入れ方：「Smart Account と同期」で、シートのシャーシ番号のエッジが Valid で並ぶ → Send to Controllers
   - ポイント：このリストに載って Controller に送られたエッジだけが参加できる（知らない機器をつながせない仕組み）
6. **エッジ（C8300）の設定（CLI）**（「お題127\_…\_SDWANエッジ\_C8300」の全シート）
   - 対象：DC-ED1・DC-ED2・OSA-ED1・NGY-ED1
   - 入れ方：`enable` → `config-transaction` で入り、次の順に入れる。commit は 3 回（ⓐ・ⓑ・ⓒ）。write memory は要らない
   - ① 共通設定の分類「基本」：ACL・line・ユーザーなど（IOS の全機器共通と同じ。「コマンド・設定箇所」がそのままコマンド）。ホスト名は「可変\_基本」
   - ② `system` の下：共通設定の organization-name・vbond と、「可変\_SD-WAN」の system-ip・site-id
   - ③「可変\_インターフェース」：WAN 側（説明が INET・MPLS）の IP と `no shutdown`
   - ④「可変\_ルーティング」のスタティックルート（WAN ごとの既定ルート）→ ⓐ `commit`
   - ⑤ WAN ごとに `interface Tunnel＜n＞`（`ip unnumbered ＜WAN の IF＞`・`tunnel source ＜WAN の IF＞`・`tunnel mode sdwan`）。続けて `sdwan` の下：「可変\_SD-WANトンネル」の行ごとに `interface ＜インターフェース＞` → `tunnel-interface` → カプセル化・`color ＜カラー＞`（restrict が「あり」なら `color ＜カラー＞ restrict`）・max-control-connections。続けて「可変\_SD-WAN」の OMP（`omp` の下に値の行）→ ⓑ `commit`
   - ⑥ LAN 側：共通設定の VRF（`vrf definition`）→「可変\_インターフェース」の LAN の IP（その他の設定の vrf forwarding も）→「可変\_ルーティング」の OSPF → ⓒ `commit`
   - commit を分ける理由：シスコの手順では、WAN 側のインターフェースと既定ルートを先に commit してから、トンネルを入れる。`interface Tunnel`（tunnel mode sdwan）と `sdwan` の `tunnel-interface` は組で使うもので、片方だけでは commit できない（Tunnel だけを commit すると「Tunnel interface doesn't have corresponding sdwan GigabitEthernet0/0/0 interface.」で止まる）。LAN 側を分けておくと、つながらないときに WAN・トンネルの問題か LAN 側の問題かを切り分けやすい
   - 確認：`show sdwan control connections`（vsmart 2 本と vmanage）、`show sdwan bfd sessions`、`show sdwan omp routes`
   - ポイント：つながらないときは `show sdwan control connection-history` のエラーを見る（SERNTPRES は WAN Edge リストの Send 忘れ、CTORGNMMIS は組織名の違い）。実機ではエッジを Manager に参加させたあと、設定は Manager のテンプレート（構成グループ）で配るのが基本
7. **Controller を Manager の管理にする（GUI）**（Controller の共通設定：設定の管理）
   - 画面：Configuration → Devices → Controllers
   - 入れ方：CONTROLLER1・CONTROLLER2 の「テンプレートを適用」を押す（Mode が vManage になる）
   - ポイント：Controller が CLI モードのままだと、次のポリシーを Activate できない
8. **Centralized Policy（GUI）**（Manager の共通設定：分類「ポリシー」）
   - 画面：Configuration → Policies
   - 入れ方：ポリシー名を入れて保存 → Topology（種類・VPN List・Hub Sites・Spoke Sites）→ Application Aware Routing（VPN List・Match DSCP・Preferred Color）→ Activate
   - 確認：エッジで `show sdwan policy from-vsmart`。スポークどうしの BFD が消え、音声（DSCP 46）が mpls を通る
   - ポイント：ポリシーはまず 1 つの VPN・少ないサイトで試し、`show sdwan policy service-path` で通り道を確かめてから広げる

### 確認

- Manager の Monitor → Overview：Validator 1/1、Controller 2/2、WAN Edge 4/4
- OSA-ED1 で `show sdwan bfd sessions` に NGY-ED1 が出ない（Hub-and-Spoke）
- お題集のお題 127 の確認項目
