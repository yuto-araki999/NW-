# 資料34 AAA　認証・認可・アカウンティング

TACACS+/RADIUS・機器管理・802.1X/MAB・証明書・フェイルオープン・運用

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 12枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: AAAは2つの用途に分けて考える。「機器を管理する人」と「網につなぐ端末」

- **3つのA**: 誰か(認証)、何ができるか(認可)、何をしたか(記録)
- **機器管理はTACACS+**: コマンド単位の認可と記録ができる
- **端末接続はRADIUS**: 802.1X、VLAN割当、ACL配布に使う
- **緊急用のローカル**: サーバ全断でも入れる手段を必ず残す
- **共有IDを廃止**: 個人ID+多要素認証で操作者を特定する
- **締め出しに注意**: 設定順序を誤ると自分が入れなくなる

**※ 用語**: 802.1X = つなぐ前に、人や端末を確かめる仕組み / RADIUS = 認証サーバに問い合わせる約束

## スライド3: TACACS+とRADIUSの違いと使い分け

**要旨**: 「どちらか一方」ではなく、用途で両方使うのが標準的

| 観点 | TACACS+ | RADIUS |
| --- | --- | --- |
| 主な用途 | **機器の管理者認証** | **端末・利用者のネットワーク接続** |
| 通信 | TCP 49 / TLS版 TCP 300 | UDP 1812・1813 / RadSec TCP 2083 |
| 暗号化 | 本文を難読化(共有鍵)。TLS 1.3版が標準化 | パスワード部分のみ。RadSecで全体を保護 |
| 認証と認可 | 分離できる | 応答1回にまとめて返す |
| コマンド認可 | 可能(1コマンドごと) | 原則不可(権限レベルのみ) |
| 規格 | RFC 8907、9887(TLS) | RFC 2865、2866、6614 |
| 拡張 | — | CoA(RFC 5176)で接続中に変更 |

- **サーバ製品**: Cisco ISE(両対応)、FreeRADIUS、Windows NPS(RADIUSのみ)など
- **NPSで管理者認証**: 権限レベルをVSA(shell:priv-lvl=15)で返せる。コマンド単位の記録はできない
- **暗号化の動向**: 共有鍵方式の弱点が指摘されており、TLS版や管理網+IPsecでの保護が推奨される

> **要確認**: TLS版TACACS+・RadSecの対応は装置とサーバの版数に依存する。導入時に両方の対応表を確認する

**※ 用語**: RADIUS = 認証サーバに問い合わせる約束

## スライド4: 機器管理のAAA設計: 役割と権限を先に決める

**要旨**: 「全員が特権」から、役割ごとの最小権限へ

【構成図】
- 箱: 管理者 (個人ID+MFA)、踏み台 操作記録、機器、ISE-1、ISE-2、AD / IdP
- 線: 管理者 (個人ID+MFA) → 踏み台 操作記録
- 線: 踏み台 操作記録 → 機器 (SSH)
- 線: 機器 — ISE-1 (TACACS+)
- 線: 機器 — ISE-2 (予備)
- 線: ISE-2 — AD / IdP (照合)

| 役割 | 権限 | できること |
| --- | --- | --- |
| 監視 | 15 + show系だけ許可 | 状態確認 |
| 一次運用 | コマンド集合A | ポート開閉、VLAN割当 |
| 設計・構築 | 15 全許可 | すべて |
| 自動化 | 専用ID、コマンド集合B | 設定投入、収集 |
| 緊急用 | ローカルID、封印管理 | サーバ全断時のみ |

- **権限レベル1〜15の限界**: レベルごとにコマンドを割り当てる方式は管理しきれない。レベルは15に統一し、TACACS+のコマンド認可で絞る
- **多要素認証**: 踏み台またはISE連携で必須化。機器ごとに設定するより踏み台に集約するほうが楽
- **退職・異動**: ADグループで管理し、IDの停止が全機器へ即時反映される状態にする
- **自動化ID**: パスワード共有ではなくSSH鍵や短期の認証情報。接続元IPも限定

## スライド5: 機器管理の設定例: 締め出されない順序で入れる

**要旨**: ローカルID → サーバ登録 → 別セッションで確認 → VTYへ適用 の順に進める

```text
username emergency privilege 15 algorithm-type scrypt
  secret <十分に長い値>
aaa new-model
!
tacacs server ISE1
 address ipv4 10.254.0.41
 key 6 <暗号化済みの鍵>
 timeout 3
tacacs server ISE2
 address ipv4 10.254.0.42
 key 6 <暗号化済みの鍵>
aaa group server tacacs+ TAC
 server name ISE1
 server name ISE2
 ip vrf forwarding Mgmt-vrf
 ip tacacs source-interface GigabitEthernet0/0
!
aaa authentication login default group TAC local
aaa authentication enable default group TAC enable
aaa authorization exec default group TAC local if-authenticated
aaa authorization commands 15 default group TAC local
aaa accounting exec default start-stop group TAC
aaa accounting commands 15 default start-stop group TAC
aaa authentication login CONSOLE local
line con 0
 login authentication CONSOLE
```

- **localの意味**: サーバが「無応答」のときだけ使う。「拒否」された場合はローカルに進まない
- **コンソール**: ローカル認証だけにして、最後の入口を確保する
- **secret 9 / type 6**: 平文、type 7、type 5は使わない。鍵の暗号化は key config-key password-encrypt と password encryption aes
- **コマンド認可の遅延**: 1コマンドごとに問い合わせる。貼り付け作業が遅くなるため、timeoutを短く
- **試験**: # test aaa group TAC <user> <pass> new-code。1台目を止めて2台目で入れるかも確認
- **reload in 10**: 適用前に仕掛け、確認後に reload cancel

**※ 用語**: TAC = Ciscoの技術の問い合わせ窓口

## スライド6: 802.1Xの構成: 端末・スイッチ・サーバの3者

**要旨**: スイッチは中継役。認証が通るまでポートはEAP以外を通さない

【やり取りの図: 登場者 = 端末 (サプリカント)、スイッチ (認証装置)、RADIUS (認証サーバ)】
1. 端末 (サプリカント) → スイッチ (認証装置): リンクUP / EAPOL-Start
2. スイッチ (認証装置) → 端末 (サプリカント): EAP-Request/Identity
3. 端末 (サプリカント) → RADIUS (認証サーバ): EAP応答 (スイッチがRADIUSに載せ替え)
4. RADIUS (認証サーバ) → 端末 (サプリカント): EAP-TLS: 証明書を相互に検証
5. RADIUS (認証サーバ) → スイッチ (認証装置): Access-Accept + VLAN/dACL/SGT
6. スイッチ (認証装置) → 端末 (サプリカント): EAP-Success → ポート開放

| EAP方式 | 認証情報 | 評価 |
| --- | --- | --- |
| **EAP-TLS** | 端末・利用者の証明書 | 推奨。配布の仕組みが必要 |
| PEAP-MSCHAPv2 | ID/パスワード | 弱い。Windowsの資格情報保護と相性が悪い |
| TEAP | 端末+利用者を連結 | Windows 10以降とISEで利用可 |
| MAB | MACアドレス | **認証ではなく識別**。電話、複合機用 |

> **設計**: サーバ証明書の検証を端末側で必ず有効にする。無効のままだと、偽のアクセスポイントに認証情報を渡してしまう

**※ 用語**: MAB = 802.1Xが使えない機器を、MACアドレスで認証すること / SGT = 利用者や端末に付ける、グループの札 / 802.1X = つなぐ前に、人や端末を確かめる仕組み / RADIUS = 認証サーバに問い合わせる約束

## スライド7: スイッチ側の設定例とポート動作

**要旨**: 認証方式の順番、複数端末、失敗時の扱いを決める

```text
radius server ISE1
 address ipv4 10.254.0.41 auth-port 1812 acct-port 1813
 key 6 <鍵>
aaa group server radius RAD
 server name ISE1
aaa authentication dot1x default group RAD
aaa authorization network default group RAD
aaa server radius dynamic-author
 client 10.254.0.41 server-key 6 <鍵>
dot1x system-auth-control
interface GigabitEthernet1/0/10
 switchport access vlan 120
 switchport voice vlan 130
 authentication host-mode multi-domain
 authentication order dot1x mab
 authentication priority dot1x mab
 authentication event server dead action authorize vlan 120
 authentication port-control auto
 mab
 dot1x pae authenticator
 dot1x timeout tx-period 7
```

| host-mode | 許す端末 |
| --- | --- |
| single-host | 1台だけ |
| multi-domain | データ1+音声1 |
| multi-auth | 複数を個別に認証 |
| multi-host | 1台が通れば全部。**避ける** |

- **MABの待ち時間**: dot1xの応答を tx-period×(再送2回+1) 待つ。7秒なら約21秒。長いと電話やPXEが失敗する
- **CoA**: 認証後に感染が判明した端末を、サーバから切断・隔離できる。UDP1700/3799

**※ 用語**: MAB = 802.1Xが使えない機器を、MACアドレスで認証すること

## スライド8: サーバ停止時の動作: 止めるか、通すか

**要旨**: RADIUSの全断が「全社員がつながらない」にならないように決めておく

| 方針 | 動作 | 向く場所 |
| --- | --- | --- |
| フェイルオープン(Critical VLAN) | 限定VLANまたは通常VLANで許可 | オフィス、工場、病院 |
| フェイルクローズ | 新規接続を拒否 | 機密エリア |
| 既存の維持 | 認証済みはそのまま。再認証だけ延期 | 共通で設定 |

- **サーバ配置**: 2か所以上。WAN断の拠点では到達できないため、拠点内に置くかフェイルオープンを必須に
- **依存先**: AD、証明書の失効確認(CRL/OCSP)、DNS、時刻も同じく冗長化
- **検知**: automate-testerで定期的に生死確認し、復旧時に一斉再認証が起きないよう分散

**段階導入: 3つのモードで進める**

【流れ図】
1. **監視モード**: 認証は実施、失敗しても通す(open)
2. **結果の分析**: 失敗端末を洗い出しMAB登録
3. **低影響モード**: 事前ACLで最低限だけ許可 (強調)
4. **制限モード**: 認証成功のみ通す
5. **拡大**: 1フロアずつ、2週間ごと

**※ 用語**: CRL = 使えなくなった証明書の一覧 / OCSP = 証明書が有効かを、1枚ずつ問い合わせる方法 / MAB = 802.1Xが使えない機器を、MACアドレスで認証すること / RADIUS = 認証サーバに問い合わせる約束

## スライド9: 認可の活用: VLAN・dACL・SGTの配り分け

**要旨**: 同じポートでも、つないだ人と端末で行き先を変える

| 方式 | 配るもの | 長所 | 短所 |
| --- | --- | --- | --- |
| 動的VLAN | VLAN番号または名前 | 既存設計と相性がよい | VLANが増える。IPが変わる |
| dACL | ACLの中身 | VLANを変えずに制限 | 端末数×行数のTCAM |
| SGT | 役割の番号 | 宛先側の変更が少ない、IP非依存 | 対応機器と行列の管理 |
| URLリダイレクト | 案内ページ | 来訪者登録、端末の是正 | HTTPSでは証明書警告 |

| 対象 | 認証 | 割当の例 |
| --- | --- | --- |
| 社員PC | EAP-TLS(端末+利用者) | VLAN120、SGT 10 |
| 個人端末 | 登録済み証明書 | VLAN140、インターネットのみ |
| IP電話 | MAB+機種の判定、または証明書 | 音声VLAN130 |
| 複合機・カメラ | MAB+プロファイリング | VLAN160、SGT 60、dACL |
| 来訪者 | Web認証・受付発行 | VLAN150 |
| 未登録 | なし | 隔離または拒否 |

- **動的VLANの属性**: Tunnel-Type=VLAN(13)、Tunnel-Medium-Type=802(6)、Tunnel-Private-Group-ID=VLAN名。**名前で返す**と拠点ごとの番号差を吸収できる
- **プロファイリング**: DHCP、LLDP、HTTPの特徴から機種を推定し、MAC詐称を減らす

**※ 用語**: TCAM = ACLや経路を高速に調べる、機器の中の専用メモリ。容量に限りがある / MAB = 802.1Xが使えない機器を、MACアドレスで認証すること / SGT = 利用者や端末に付ける、グループの札

## スライド10: ログと監査: 記録が証拠として使える状態にする

**要旨**: 「誰が、いつ、どこから、どの機器で、何を実行したか」が1行で追えること

| 記録 | 内容 | 保存の目安 |
| --- | --- | --- |
| 認証の成功・失敗 | ID、接続元、機器、方式 | 1年以上 |
| コマンド実行 | 全コマンドと時刻、結果 | 1年以上 |
| 端末接続 | ID、MAC、スイッチ・ポート、IP、VLAN | 1年 |
| 権限変更 | ISE/ADの設定変更者 | 3年など規程に従う |
| 緊急用IDの使用 | 使用即時に通知 | 無期限 |

- **時刻**: 全機器をNTPで同期し、タイムゾーンを統一(JST表記かUTCか)
- **改ざん対策**: 機器の外へ即時転送し、管理者自身が消せない場所に保存
- **アラート例**: 深夜の特権ログイン、短時間の連続失敗、緊急用IDの使用、設定変更の未申請分
- **IPとの突合**: DHCPログ・RADIUSアカウンティングで端末を特定できるか定期的に試す

```text
# show aaa servers
# show access-session interface Gi1/0/10 details
# show logging | include SEC_LOGIN|PARSER
archive
 log config
  logging enable
  hidekeys
  notify syslog contenttype plaintext
```

**※ 用語**: RADIUS = 認証サーバに問い合わせる約束

## スライド11: 切り分けとよくある事故

**要旨**: ログは「機器側」と「サーバ側」の両方を見る。片方だけでは原因が分からない

| 症状 | 原因 | 対処 |
| --- | --- | --- |
| 全員ログイン不可 | 共有鍵の不一致、送信元IPの違い(未登録) | source-interface、サーバの機器登録 |
| ローカルに切り替わらない | サーバが「拒否」を返している | サーバ側の規則。無応答との違いを理解 |
| ログインが遅い | 1台目停止でtimeout×再送を待つ | timeout短縮、deadtime設定 |
| 入れるがコマンド不可 | 認可の規則、local認可の未設定 | コマンド集合、緊急用IDの確認 |
| 802.1Xが時々失敗 | 証明書期限、時刻ずれ、省電力復帰 | サーバログの失敗理由コード |
| 大量のMAB失敗 | 未登録端末、MACランダム化 | 登録手順、MDMで固定 |
| 再起動後につながらない | VLAN名の不一致、dACLの取得失敗 | show access-session details |

> **注意**: AAAの変更は、必ず「既存セッションを1つ残したまま」別ウィンドウで新規ログインを試す。成功するまで保存(write)しない

**※ 用語**: ウィンドウ = 返事を待たずに、まとめて送ってよい量 / MAB = 802.1Xが使えない機器を、MACアドレスで認証すること / 802.1X = つなぐ前に、人や端末を確かめる仕組み

## スライド12: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 対象 | 管理者 / 端末 | TACACS+ / RADIUS |
| ID基盤 | AD/IdP連携、MFA | 踏み台でMFA |
| 役割 | 権限とコマンド集合 | 5役割 |
| 緊急用 | ID、保管、通知 | 封書+使用時通知 |
| 端末認証 | EAP方式、MAB対象 | EAP-TLS、電話等はMAB |
| 停止時 | 開放 / 遮断 | 執務室は開放 |
| 記録 | 項目、保存期間 | 1年、改ざん不可 |

**参考規格・資料**

- **RFC 8907 / 9887**: TACACS+ / TLS 1.3版
- **RFC 2865 / 2866**: RADIUS
- **RFC 5176 / 6614**: CoA / RadSec
- **IEEE 802.1X-2020**: ポート認証
- **RFC 9190**: EAP-TLS 1.3
- **Cisco**: Security設定ガイド、ISE管理ガイド

**※ 用語**: MAB = 802.1Xが使えない機器を、MACアドレスで認証すること / 802.1X = つなぐ前に、人や端末を確かめる仕組み / RADIUS = 認証サーバに問い合わせる約束
