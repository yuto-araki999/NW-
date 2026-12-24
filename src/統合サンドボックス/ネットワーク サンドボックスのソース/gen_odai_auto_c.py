#!/usr/bin/env python3
"""docs/odai_auto_c.md（お題 199〜201 障害対応）を gen_tshoot_auto.py の申告から作る。"""
import importlib.util, os
D = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("g", os.path.join(D, "gen_tshoot_auto.py")); g = importlib.util.module_from_spec(spec); spec.loader.exec_module(g)

HEAD = {
    "200": ("障害対応 94 Python と Netmiko", "お題 196 を解答例どおりに仕上げた環境（AUTO1 の /root/netauto に collect.py・deploy.py、3 台に VLAN 10・30・99）で起きた障害です。自動化のスクリプトが止まったら、まず最後に出た例外の種類を読みます。NetmikoTimeoutException（TCP でつながらない）、NetmikoAuthenticationException（つながったが認証できない）、ValueError など（ログインできたあとの操作で失敗）で、見る所が変わります。次に、スクリプトと同じことを手でやってみます（ssh netadmin@＜機器＞）。"),
    "201": ("障害対応 95 RESTCONF と NETCONF", "お題 198 を解答例どおりに仕上げた環境（3 台で RESTCONF と NETCONF、CORE は candidate も有効、aaa new-model なのでコンソールは netadmin でログイン）で起きた障害です。API の問い合わせは「つながらない（ConnectionError・SSHError）」と「つながるが断られる（401・RPCError）」に分け、curl -k -v や手の ssh で同じことを試し、機器の aaa・ip http・netconf-yang の行と ACL を見ます。"),
    "202": ("障害対応 96 Ansible と Git", "お題 199 を解答例どおりに仕上げた環境（AUTO1 の ~/netops を Git で管理、vault のパスワードは Vault#Pass1）で起きた障害です。Ansible の失敗は、PLAY RECAP と fatal の行の msg を読みます。機器の設定がおかしいときも、データ（Git の記録）がおかしいときもあります。データで機器を合わせているので、機器だけ手で直しても次に流すと戻ってしまいます。git status・git log・git show・git diff で「いつ・だれが・何を変えたか」を確かめます。"),
}
CHECK = {
    "200-1": ("./collect.py で ACC2 も OK になり、最後が「成功 3 台・失敗 1 台 ['ACC3']」", "ssh netadmin@acc2 はどう失敗する？（Connection refused は「その番号で待っていない」）。ACC2 の vty の transport input は何になっている？"),
    "200-2": ("./deploy.py が ACC2 まで進み、3 台とも（変更なし）", "ssh netadmin@acc1 でログインして show privilege。設定モードに入るにはいくつの権限が要る？ ユーザーの権限はどこで決まる？"),
    "200-3": ("./collect.py で CORE も OK（C9300-24T）、show running-config | section line vty が login local", "パスワードは合っているのに認証できない。CORE の vty は、だれのパスワードで認証している？（login と login local のちがい）"),
    "201-1": ("./restconf_if.py が HTTP 200 で表を出し、./nc_caps.py もつながる。ssh netadmin@core で CORE#", "curl -k -i -u … の error-tag は？ ssh でログインしたときのプロンプトが > なのはなぜ？ aaa の 3 行のうち、足りないのはどれ？"),
    "201-2": ("./restconf_vlan.py add 60 LAB が 3 台とも HTTP 204 OK（確かめたら delete 60）", "ACC1 の HTTPS に「どこから」の制限がある。show running-config | include ip http と show access-lists。AUTO1 のアドレスは？"),
    "201-3": ("./nc_vlan.py list で ACC2 も VLAN が出る。show access-lists が permit 10.198.99.0, wildcard bits 0.0.0.255", "show access-lists NETCONF-ACL の表示は、書いたとおりになっている？ ACL の 2 つ目の数字はサブネットマスク？ ワイルドカードマスク？"),
    "202-1": ("ansible-playbook gather.yml で acc2 も ok（changed=0）", "ssh netadmin@acc2 も Connection refused。ACC2 で show ip ssh。SSH のサーバーが動くには何が要る？（お題 195 の前にスイッチに入っていた設定を思い出す）"),
    "202-2": ("3 台の show vlan brief に 30 PRINTER、Git の記録に取り消しのコミット（Revert）", "機器に vlan 30 を手で作っても、次に vlans.yml を流すとまた消える。だれがいつデータを変えた？ git log と git show HEAD。過去を書きかえずに取り消すには？"),
    "202-3": ("ansible-playbook ports.yml が 3 台とも ok、git status が clean", "ERROR! の説明に出るファイルと行。git status と git diff で、昨日の書きかけの変更を見る。YAML の字下げはそろっている？"),
}


def main():
    md = []
    for top in ("200", "201", "202"):
        t, intro = HEAD[top]
        md.append("<!--SEC %s-->" % top)
        md.append("## お題 %s %s\n" % (top, t))
        md.append(intro + "\n")
        for s in g.SCEN:
            if not s["no"].startswith(top):
                continue
            ck, hint = CHECK[s["no"]]
            md.append("### %s %s\n" % (s["no"], s["title"]))
            md.append("> 申告（ネットワーク担当）：%s\n" % s["ticket"])
            md.append("- [ ] %s\n" % ck)
            md.append("ヒント：%s\n" % hint)
    open(os.path.join(D, "docs", "odai_auto_c.md"), "w").write("\n".join(md))
    print("docs/odai_auto_c.md")


if __name__ == "__main__":
    main()
