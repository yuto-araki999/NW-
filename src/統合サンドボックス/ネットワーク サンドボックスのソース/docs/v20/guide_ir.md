## セキュリティ事故の一次対応（お題 228・229）で使うコマンド

事故にそなえる準備と、事故のときに「見つける・突きとめる・証拠を残す・封じ込める」ためのコマンドです。ルーター（IOS 15）・L3 スイッチ・Catalyst 2960 と、監視サーバー MON（Linux）で使います。パスワード・アドレス・日時はラボ用の値です。お題の不審な通信・スキャン・総当たりは、シミュレーターの「事故の役」が、ふつうの通信と同じ道で起こしています。

準備（設定）：

| コマンド | すること |
| --- | --- |
| clock timezone JST 9 0・ntp server アドレス | 時刻を日本時間にして、NTP で合わせる（show clock・show ntp associations） |
| service timestamps log datetime msec localtime show-timezone | ログの時刻を日本時間・ミリ秒で付ける |
| logging host アドレス・logging trap informational・logging buffered 64000 informational | ログを MON に送る（informational 以上）。機器の中にも残す |
| login on-failure log・login on-success log | ログインの失敗（%SEC_LOGIN-4-LOGIN_FAILED）と成功（%SEC_LOGIN-5-LOGIN_SUCCESS）を記録する。ユーザー名・送信元・ポートが出る |
| login block-for 秒 attempts 回 within 秒 | 決めた秒数のうちに決めた回数失敗したら、決めた秒数のあいだ SSH・telnet のログインを止める（Quiet Mode。%SEC_LOGIN-1-QUIET_MODE_ON・%SEC_LOGIN-5-QUIET_MODE_OFF） |
| login quiet-mode access-class ACL | Quiet Mode のあいだも、ACL で許した相手（管理 LAN）は入れる。その相手の失敗は数えない |
| archive → log config → logging enable・notify syslog contenttype plaintext・hidekeys | だれがどのコマンドを入れたかを記録する（show archive log config all）。notify syslog で MON にも送る（%PARSER-5-CFGLOG_LOGGEDCMD）。hidekeys でパスワードは ***** |
| ACL の行の最後に log | その行に一致した通信を記録する（%SEC-6-IPACCESSLOGP：TCP・UDP、IPACCESSLOGDP：ICMP、IPACCESSLOGS：standard ACL） |
| ip flow ingress（インターフェース）・ip flow-export destination アドレス ポート・ip flow-export version 9・ip flow-export source | NetFlow。入ってくる通信を記録して MON（nfcapd）に送る（show ip cache flow） |
| vlan 999・name QUARANTINE | 隔離用の VLAN。ゲートウェイも作らず、トランクにも通さない |

調べる・証拠を残す：

| コマンド | わかること |
| --- | --- |
| show clock | 証拠を残すときは、最初に時刻を残す |
| show logging [\| include 文字] | 機器の中のログ。LOGIN・CONFIG_I・IPACCESS・QUIET などで絞る |
| show users | いまこの機器に入っている人（Line・User・Location）。* が自分 |
| show login | login block-for の設定と、いまの状態（Normal-Mode／Quiet-Mode。Quiet-Mode の行は（シミュレータ）の注記） |
| show archive log config all | 入れたコマンドの記録（idx・user@line・コマンド） |
| show archive config differences flash:baseline.cfg system:running-config | 控えといまのちがい（変えられたところ） |
| show access-lists [名前] | ACL の行と matches |
| show ip arp [アドレス] | アドレス → MAC（ゲートウェイの機器で見る） |
| show mac address-table address MAC・interface ポート | MAC → ポート。トランクに出たら、その先のスイッチでもう一度 |
| show interfaces status | ポートの説明・つながっているか・VLAN |
| show ip cache flow | NetFlow のキャッシュ（送信元・あて先・ポートは 16 進数：01BB＝443） |
| show ip nat translations | NAT の表（内のアドレス ↔ 外のアドレス・ポート） |
| show ip dhcp snooping binding | DHCP snooping が覚えた、MAC・アドレス・ポートの組 |
| copy running-config flash:名前 | いまの設定を控える（攻撃者が変えた設定も証拠） |

MON（Linux）：

| コマンド | わかること |
| --- | --- |
| ls /var/log/network/・tail・grep -c 文字 ファイル | 機器ごとのログ（edge-rtr.log・core-sw.log・acc-sw1.log・acc-sw2.log）。件数を数える |
| nfdump -R /var/cache/nfdump -o line ["src ip アドレス"・"host アドレス"] | NetFlow の記録を 1 行ずつ（いつ・どこから・どこへ・ポート） |
| nfdump -R /var/cache/nfdump -s srcip/flows・-s dstip/flows | 通信の多い送信元・あて先の順位 |
| mkdir・cp・nfdump … > ファイル | 証拠のファイルを残す |

封じ込める：

| コマンド | すること |
| --- | --- |
| switchport access vlan 999（ポート） | 端末を隔離 VLAN に移す（リンクはつながったまま。電源は切らない） |
| shutdown（ポート） | ポートを止める（持ちこまれた機器など） |
| 番号 deny ip any host アドレス log（出口の ACL） | 外の相手への通信を全社で止めて記録する。番号を付けて permit より上に |
| access-class ACL in（line vty） | SSH できる相手を絞る。外からの総当たりはログイン画面まで届かなくなる |
| ip dhcp snooping・ip dhcp snooping vlan・ip dhcp snooping trust（アップリンク）・no ip dhcp snooping information option | 社内の DHCP サーバー以外の返事を止める。option 82 を入れたままだと、IOS の DHCP サーバー（CORE-SW）がアドレスを返さない |

よくある表示：

| 表示 | 意味 |
| --- | --- |
| %SEC_LOGIN-4-LOGIN_FAILED: Login failed [user: …] [Source: …] [localport: 22] | SSH のログイン失敗。送信元が外なら総当たりの疑い（お題 229-1） |
| %SEC_LOGIN-1-QUIET_MODE_ON: Still timeleft for watching failures is N secs, … [ACL: …] | 失敗が続いたので Quiet Mode に入った。[ACL] は quiet-mode access-class（なければ sl_def_acl） |
| %SEC-6-IPACCESSLOGP: list 名前 denied tcp 送信元(ポート) -> あて先(ポート), 1 packet | ACL で拒否した通信。同じ送信元からいろいろなあて先・ポートならスキャンの疑い（お題 229-2） |
| %PARSER-5-CFGLOG_LOGGEDCMD: User:… logged command:… | archive log config の記録（お題 229-3） |
| DHCP Server …: 192.168.1.1 など社外のアドレス | 持ちこまれた DHCP サーバー（お題 229-4） |
