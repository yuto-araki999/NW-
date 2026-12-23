## Juniper SRX300・EX2300（お題 236・237）で使うコマンド

Juniper の SRX300（ファイアウォール）と EX2300（スイッチ）は、どちらも Junos OS です。root でコンソールに入ると FreeBSD のシェル（`root@FUK-SRX%`、EX は `root@FUK-SW:RE:0%`）から始まり、`cli` で運用モード（`>`）、`configure` で設定モード（`#`、上に `[edit]`）に入ります。EX ではプロンプトの上に `{master:0}` も出ます。設定は候補にたまり、`commit` で動きます（保存も兼ねる）。コマンドは区別できるところまで省略できます（`sh int ter`）。

モードとコミット：

| コマンド | すること |
| --- | --- |
| cli | シェル（%）から Junos の CLI に入る |
| configure | 設定モードに入る（「Entering configuration mode」）。commit していない変更があると「The configuration has been changed but not committed」 |
| set … | 候補に設定を足す（同じ階層の設定は 1 行にまとめてよい） |
| delete … | 候補から設定を消す。ないものは「warning: statement not found」 |
| edit 階層・top・up | 階層に入る・一番上に戻る・1 つ上に戻る（上の [edit …] が変わる） |
| show・show 階層 | いまの階層から下の候補を見る |
| show \| compare | 候補とコミット済みのちがい（+ 足す・- 消す・! 順番が変わった） |
| show \| display set | set の形で見る |
| commit check | 確かめるだけ（「configuration check succeeds」） |
| commit・commit and-quit | 動かす（「commit complete」）・動かして設定モードを出る |
| rollback・rollback 1 | 候補をコミット済みに戻す・1 つ前のコミットの設定を読みこむ（「load complete」。そのあと commit） |
| insert … policy A before policy B | ポリシーの順番を変える（A を B の上に） |
| run show … | 設定モードのまま運用モードのコマンド |
| exit・exit configuration-mode | 1 つ前の階層に戻る（一番上では設定モードを出る）・すぐに出る |
| request system reboot | 再起動（「Reboot the system ? [yes,no] (no)」）。commit した設定で起動し、候補は消える |

system（2 台とも）：

| コマンド | すること |
| --- | --- |
| set system host-name FUK-SRX・set system time-zone Asia/Tokyo | ホスト名・時刻（日本） |
| set system root-authentication plain-text-password | root のパスワード（最初の commit の前に要る） |
| set system login user netadmin class super-user authentication plain-text-password | 管理ユーザーを作る（New password: と Retype new password: を聞かれる）。show では encrypted-password で出る |
| set system services ssh | SSH で入れるようにする（root は root-login allow のときだけ） |
| set routing-options static route 0.0.0.0/0 next-hop GW | 既定の経路 |

EX（VLAN とポート）：

| コマンド | すること |
| --- | --- |
| set vlans SALES vlan-id 10 | VLAN を作る（名前で使う） |
| set interfaces ge-0/0/0 unit 0 family ethernet-switching interface-mode access vlan members SALES | アクセスポート |
| set interfaces ge-0/0/11 unit 0 family ethernet-switching interface-mode trunk vlan members [ SALES GUEST MGMT ] | トランク（タグ付きで通す VLAN）。タグなしを通すなら native-vlan-id |
| set interfaces interface-range 名前 member-range ge-0/0/0 to ge-0/0/7 | ポートの束を作る。設定はその名前に（unit 0 family ethernet-switching …） |
| set interfaces irb unit 99 family inet address 10.40.99.2/24 | irb（SVI）のアドレス |
| set vlans MGMT l3-interface irb.99 | irb を VLAN と結びつける（これがないと irb は down） |

SRX（インタフェース・ゾーン・ポリシー・NAT・DHCP）：

| コマンド | すること |
| --- | --- |
| set interfaces ge-0/0/0 unit 0 family inet address 203.0.113.42/30 | アドレス（unit 0） |
| set interfaces ge-0/0/1 vlan-tagging・unit 10 vlan-id 10 family inet address … | VLAN ごとの論理インタフェース（Cisco のサブインタフェース）。vlan-tagging がないと unit 0 しか使えない |
| set security zones security-zone trust interfaces ge-0/0/1.10 | インタフェース（unit）をゾーンに入れる。どのゾーンにもないと通信を捨てる |
| set security zones security-zone trust host-inbound-traffic system-services ping（ssh・dhcp） | SRX 自身あての通信を許可（ゾーンごと、またはインタフェースごと） |
| set security policies from-zone trust to-zone untrust policy 名前 match source-address any destination-address any application any | ポリシーの条件（アドレスは any か address-book の名前、application は any か junos-http など） |
| set security policies … policy 名前 then permit（deny・reject） | ポリシーの動作。上から順に見て、どれにも一致しなければ deny-all |
| set security address-book global address SHARE 198.51.100.70/32 | アドレスに名前を付ける（ポリシーで使う） |
| set security nat source rule-set 名前 from zone [ trust guest ]・to zone untrust | 送信元 NAT をかける向き |
| set security nat source rule-set 名前 rule 名前 match source-address 0.0.0.0/0・then source-nat interface | 出ていくインタフェースのアドレスに変える |
| set system services dhcp-local-server group 名前 interface ge-0/0/1.10 | DHCP で配るインタフェース（ゾーンの host-inbound-traffic に dhcp も要る） |
| set access address-assignment pool 名前 family inet network・range r1 low … high …・dhcp-attributes router …・name-server … | 配る範囲・ゲートウェイ・DNS |

調べる（運用モード）：

| コマンド | わかること |
| --- | --- |
| show configuration・show configuration 階層 | コミット済みの設定（「## Last commit: … by …」）。\| display set で set の形 |
| show interfaces terse | インタフェースと unit の Admin・Link、アドレス（inet）、eth-switch |
| show route | 経路（Static・Direct・Local。「> to 次の機器 via インタフェース」） |
| show system commit | コミットの記録（0 が最新。だれがいつ） |
| show vlans（EX） | VLAN ごとのポート（* はリンク up） |
| show ethernet-switching table（EX） | MAC アドレスの表 |
| show security zones（SRX） | ゾーンとインタフェース |
| show security policies（from-zone A to-zone B）（SRX） | ポリシーの順番（Sequence number）・条件・動作 |
| show security flow session（SRX） | セッション。Policy name（どのポリシーで通ったか）、In と Out（Out のあて先が NAT のあとのアドレス） |
| show dhcp server binding（SRX） | DHCP で配ったアドレス（BOUND）とインタフェース |
| ping あて先 count 5 | ping（count を付けないと止めるまで続く）。rapid で ! の形 |

よくある表示：

| 表示 | 意味 |
| --- | --- |
| unknown command.（^ 付き） | コマンドがない・つづりがちがう |
| syntax error.（^ 付き） | 設定の言葉がちがう。^ の場所がまちがい |
| The configuration has been changed but not committed | commit していない変更が候補に残っている（お題 237-4） |
| Exit with uncommitted changes? [yes,no] (yes) | commit しないで設定モードを出ようとした |
| error: configuration check-out failed | commit できない設定。上の行にどこがまちがいかが出る |
| Only unit 0 is valid for this encapsulation | vlan-tagging がないのに unit 10 などを使った |
| irb.99 up down | irb が VLAN と結びついていない（vlans の l3-interface）（お題 237-5） |
| Policy name: allow-out/4 | そのセッションを許可したポリシー（/ のあとは Index）（お題 237-3） |
| Out: … --> 10.40.20.100/… | 戻りのあて先がプライベートのまま＝NAT されていない（お題 237-2） |
| DHCP request failed.（PC） | SRX が DHCP に答えない。host-inbound-traffic の dhcp・pool・dhcp-local-server を見る（お題 237-1） |
