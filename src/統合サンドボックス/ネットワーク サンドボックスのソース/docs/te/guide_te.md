## Cisco ThousandEyes（お題 253・254）

ThousandEyes（TE）は、エージェントからアプリやサイトを測り、使えているか（Availability）と、途中の経路（Path Visualization）を見せるクラウドのサービスです。パレットの「ThousandEyes」をキャンバスに置き、IP（ラボでは 192.0.2.60）を入れます。DNS に c1.thousandeyes.com と downloads.thousandeyes.com を登録します。TE をクリックすると、右に ThousandEyes の画面が出ます。

| タブ | できること |
| --- | --- |
| Agent Settings | Enterprise Agents（名前・IP・Online／Offline・Version）、Cloud Agents（Tokyo, Japan）、+ Add New Enterprise Agent（Account Group Installation Token とインストールの 3 行） |
| Test Settings | テストの一覧、Add New Test（Test Name・Test Type（HTTP Server／Agent to Server）・URL か Target と Port・Interval・Agents・Alerts）、編集と削除 |
| Views | テストごとの結果（HTTP Server：Availability・Response Code・Response Time・Error、Agent to Server：Loss・Latency・Error）、Path Visualization、Run Now |
| Alerts | Active Alerts、Alert Rules（条件と、付いているテスト）、アラート ルールを足す |

覚えておくこと：

- エージェントは、te-agent が動いていて、トークンが合っていて、c1.thousandeyes.com の TCP 443 に届くと Online になります。名前は Linux のホスト名の最初の部分です
- テストに付けた（Alerts で Enable にした）アラート ルールだけが働きます。新しいテストには Default のルールが付きます
- （シミュレーター）ラボでは、つながり・電源・設定が変わるとすぐに測り直します。応答時間・遅れの数字と、アラートの判定（1 回の結果で決める）はラボのものです

Linux（Enterprise Agent を入れる機器）で使うコマンド：

| コマンド | 何をするか |
| --- | --- |
| `curl -Os https://downloads.thousandeyes.com/agent/install_thousandeyes.sh` | インストールのスクリプトをダウンロード |
| `chmod +x install_thousandeyes.sh` | スクリプトを動かせるようにする |
| `sudo ./install_thousandeyes.sh -b トークン` | te-agent を入れて動かす（-b は BrowserBot も入れる指定。ラボでは入れない） |
| `systemctl status te-agent`・`systemctl restart te-agent` | エージェントの状態を見る・入れ直した設定で動かし直す |
| `cat /etc/te-agent.cfg` | 設定（account-token など） |
| `cat /var/log/agent/te-agent.log` | ログ（トークンがちがうときのエラーなど） |
| `curl -v https://c1.thousandeyes.com` | エージェントから ThousandEyes の TCP 443 に届くか |

SAAS（app.saas.example）は、ラボの SaaS のサイトです。https://app.saas.example/login に 200 を返し、/ は /login へ転送、ほかのパスは 404 です。止めるときは電源を切ります。
