#!/usr/bin/env python3
"""add_tshoot_auto.js：障害対応（ネットワークの自動化編）お題 199〜201。お題 195・197・198 を解答例どおりに仕上げた状態
（run_answers_auto.py が書く out/snap/odaiNNN.json）に、問い合わせ 1 件分の障害を入れたテンプレート。
python3 gen_tshoot_auto.py"""
import json, os
D = os.path.dirname(os.path.abspath(__file__))
SNAP = os.path.join(D, "out", "snap")


def js(s):
    return json.dumps(s, ensure_ascii=False)


BASES = {196: "Jinja2 と Netmiko で設定を配る", 198: "NETCONF", 199: "Ansible のリソースモジュールと Git"}
VARS_NO30 = """ansible_connection: ansible.netcommon.network_cli
ansible_network_os: cisco.ios.ios
ansible_user: netadmin
ansible_password: "{{ vault_netadmin_password }}"
vlans:
  - vlan_id: 10
    name: USERS
  - vlan_id: 99
    name: MGMT
"""
ACC1_BROKEN = """ports:
  - name: GigabitEthernet1/0/1
    description: PC1
  - name: GigabitEthernet1/0/2
   description: PRINTER1-2F
access:
  - name: GigabitEthernet1/0/1
    mode: access
    access:
      vlan: 10
  - name: GigabitEthernet1/0/2
    mode: access
    access:
      vlan: 30
"""
SCEN = [
    # ---------------- お題 199 Python と Netmiko（お題 195）
    dict(id="ts200_1", no="200-1", base=196, title="collect.py で ACC2 だけ NG",
         ticket="AUTO1 で ./collect.py を流すと、ACC2 だけ「NG  NetmikoTimeoutException」になる（CORE・ACC1 は OK）。AUTO1 から ACC2（10.196.99.12）に ping は通り、PC2 もふつうに使えている。作業記録：先週、古い監視ツールからもつなげるように ACC2 の vty の設定を変えた。",
         fault=r"""tsAutoConf(B,"acc2","line vty 0 4\n transport input telnet");""",
         note=["collect.py：ACC2 だけ Timeout", "", "AUTO1：ssh netadmin@acc2（どう失敗する？）", "ACC2（コンソール）：show running-config | section line vty", "→ transport input"]),
    dict(id="ts200_2", no="200-2", base=196, title="deploy.py が ACC1 で止まる",
         ticket="データを変えずに ./deploy.py を流したら、CORE は（変更なし）だったが、ACC1 のところで Traceback が出て止まった（ValueError: Failed to enter configuration mode.）。ACC2 には進まない。作業記録：ACC1 のローカルユーザー netadmin を作り直した（パスワードの再設定のため）。",
         fault=r"""tsAutoConf(B,"acc1","username netadmin privilege 1 secret Minato#Adm1n");""",
         note=["deploy.py：ACC1 で ValueError", "", "AUTO1：ssh netadmin@acc1 → show privilege", "ACC1：show running-config | include username", "→ 設定モードに入れる権限？"]),
    dict(id="ts200_3", no="200-3", base=196, title="collect.py で CORE だけ認証エラー",
         ticket="./collect.py を流すと、CORE だけ「NG  NetmikoAuthenticationException」になる。パスワードは ACC1・ACC2 と同じで、ACC1・ACC2 は OK。CORE のコンソールにはつながる。作業記録：昨日、CORE の vty にパスワードを付けた（念のため）。",
         fault=r"""tsAutoConf(B,"core","line vty 0 4\n password Vty#Pass1\n login");""",
         note=["collect.py：CORE だけ Authentication", "", "AUTO1：ssh netadmin@core", "CORE：show running-config | section line vty", "→ login と login local のちがい"]),
    # ---------------- お題 200 RESTCONF・NETCONF（お題 197）
    dict(id="ts201_1", no="201-1", base=198, title="CORE の RESTCONF が 401",
         ticket="./restconf_if.py を流すと「HTTP 401」と出て Traceback（requests.exceptions.HTTPError: 401 Client Error: Unauthorized）。パスワードは合っている。ssh netadmin@core ではログインできるが、プロンプトが CORE>（前は CORE#）。作業記録：CORE の AAA の設定を整理した。",
         fault=r"""tsAutoConf(B,"core","no aaa authorization exec default local");""",
         note=["CORE：RESTCONF 401、ssh で CORE>", "", "AUTO1：curl -k -i -u … （error-tag）", "CORE：show running-config | include ^aaa", "→ ログインしたときの権限はどこで決まる？"]),
    dict(id="ts201_2", no="201-2", base=198, title="restconf_vlan.py が ACC1 で止まる",
         ticket="./restconf_vlan.py add 60 LAB を流すと、CORE は HTTP 204 OK のあと、ACC1 で Traceback（requests.exceptions.ConnectionError）が出て止まる。ACC1 には ping も ssh も通る。作業記録：セキュリティ点検の指摘で、ACC1 の HTTPS に接続元の制限を入れた（AUTO1 だけ許可したつもり）。",
         fault=r"""tsAutoConf(B,"acc1","ip access-list standard RESTCONF-ACL\n permit 10.198.99.20\nip http access-class ipv4 RESTCONF-ACL");""",
         note=["ACC1：RESTCONF に接続できない", "", "AUTO1：curl -k -v https://10.198.99.11/restconf", "ACC1：show running-config | include ip http", "show access-lists（許可しているアドレスは？）"]),
    dict(id="ts201_3", no="201-3", base=198, title="nc_vlan.py が ACC2 で止まる",
         ticket="./nc_vlan.py list を流すと、CORE・ACC1 は VLAN が出るが、ACC2 で Traceback（ncclient.transport.errors.SSHError: Could not open socket to 10.198.99.12:830）が出る。RESTCONF（./restconf_if.py 10.198.99.12）は動く。作業記録：ACC2 の NETCONF を管理 VLAN（10.198.99.0/24）からだけにした。",
         fault=r"""tsAutoConf(B,"acc2","ip access-list standard NETCONF-ACL\n permit 10.198.99.0 255.255.255.0\nnetconf-yang ssh ipv4 access-list name NETCONF-ACL");""",
         note=["ACC2：NETCONF（830）だけ開けない", "", "ACC2：show running-config | include netconf", "show access-lists NETCONF-ACL", "→ ワイルドカードマスクとサブネットマスク"]),
    # ---------------- お題 201 Ansible と Git（お題 198）
    dict(id="ts202_1", no="202-1", base=199, title="acc2 だけ fatal（Connection refused）",
         ticket="~/netops で ansible-playbook gather.yml --ask-vault-pass（vault のパスワードは Vault#Pass1）を流すと、acc2 だけ fatal: [acc2]: FAILED!（ssh connection failed: ssh connect failed: Connection refused）になる。AUTO1 から ACC2 に ping は通る。作業記録：ACC2 の SSH の鍵を作り直そうとして、古い鍵を消したところで時間切れになった。",
         fault=r"""tsAutoConf(B,"acc2","crypto key zeroize rsa");""",
         note=["acc2 だけ Connection refused", "", "AUTO1：ssh netadmin@acc2", "ACC2：show ip ssh・show crypto key mypubkey rsa", "→ SSH には何が要る？"]),
    dict(id="ts202_2", no="202-2", base=199, title="プリンターの VLAN 30 がない",
         ticket="プリンターの設置業者から連絡：「ACC1・ACC2 の Gi1/0/2（説明 PRINTER1・PRINTER2）にプリンターをつなぐ準備をしたが、スイッチに VLAN 30 がないようだ」。作業記録：昨日の夕方、佐藤さんが Ansible のデータ（~/netops）を整理して、vlans.yml を流した。vault のパスワードは Vault#Pass1。",
         fault=r"""tsGitChange(B,"/root/netops",{"group_vars/switches/vars.yml":%s},"使っていない VLAN を整理","Hanako Sato <hanako@minato.local>");
  ["core","acc1","acc2"].forEach(function(d){ tsAutoConf(B,d,"no vlan 30"); });""" % js(VARS_NO30),
         note=["プリンター（VLAN 30）が使えない", "", "ACC1：show vlan brief・show interfaces status", "AUTO1：cd ~/netops → git log・git show", "→ 直すのは機器？データ？"]),
    dict(id="ts202_3", no="202-3", base=199, title="ports.yml がすぐエラー",
         ticket="~/netops で ansible-playbook ports.yml --ask-vault-pass（Vault#Pass1）を流すと、すぐ ERROR! で止まる（acc1.yml のことが出る）。おとといまでは動いていた。作業記録：昨日、ACC1 のプリンターのポートの説明を変えようとして、途中で帰った（コミットはしていない）。",
         fault=r"""tsWrite(B,"auto1","/root/netops/host_vars/acc1.yml",%s);""" % js(ACC1_BROKEN),
         note=["ports.yml：ERROR!（acc1.yml）", "", "AUTO1：git status・git diff", "→ どの行がおかしい？（インデント）", "→ 直すか、git restore で戻す"]),
]

HEAD = r"""function tsAutoBase(B,k){ const S=JSON.parse(JSON.stringify(AUTO_SNAP[k])), D=B.net.data;
  S.devs.forEach(function(d){ D.devs.push(d); }); S.links.forEach(function(l){ D.links.push(l); });
  Object.keys(S).forEach(function(x){ if(x==="devs"||x==="links") return; if(x==="seq") D.seq=Math.max(D.seq||0,S.seq||0); else D[x]=S[x]; });
  B.net.recompute(); }
/* 設定を足して保存する（特権モードから。確認は yes） */
function tsAutoConf(B,id,text){ const s=new Session(B.net,id); s.silent=true; s.mode="P"; const go=function(l){ s.submit(l); let g=0; while(s.pend&&g++<3) s.submit("yes"); };
  go("configure terminal"); text.split("\n").forEach(go); go("end"); go("write memory"); B.net.recompute(); }
function tsWrite(B,id,p,t){ lxWrite(B.net,B.net.dev(id),p,t); }
/* Git：ファイルを書きかえて、ほかの人のコミットにする（昨日の夕方） */
function tsGitChange(B,dir,files,msg,author){ Object.keys(files).forEach(function(f){ tsWrite(B,"auto1",dir+"/"+f,files[f]); });
  B.lx("auto1",["cd "+dir,"git add -A","git commit -m '"+msg+"' --author='"+author+"'"]);
  const R=lxOf(B.net.dev("auto1")).git[dir]; const id=R.refs[R.head]; const d=new Date(); d.setDate(d.getDate()-1); d.setHours(18,12,40,0); R.commits[id].t=d.getTime(); }
(function(){ const cur=function(){ const n=App.cur&&App.cur.name; if(!n) return null; return AUTO_TS.find(function(T){ return T.name===n||(n.length>=20&&T.name.indexOf(n)===0); })||null; };
  GUIDES.unshift({k:"tsauto",t:"障害対応（ネットワークの自動化）",has:function(){ return !!cur(); },
    get h(){ const T=cur(); if(!T) return ""; return '<p><b>お題 '+esc(T.tsNo)+' の申告</b></p><p>'+esc(T.tsTicket)+'</p><ol class="steps"><li>まず再現：申告と同じスクリプト・プレイブックを流し、最後の行（例外の種類とメッセージ）を読む</li><li>例外の種類で切り分ける：Timeout・ConnectionError・SSHError ＝ つながらない（ポート・ACL・サービス）、Authentication・401 ＝ ユーザーと権限、ValueError・RPCError ＝ つながったあとの操作、ERROR!（YAML）＝ データのファイル</li><li>手でも同じことをする：ssh、curl -k -v、ping。機器側は show running-config で関係する行を見る</li><li>Ansible のデータは Git で変更を追う（git status・git log・git show・git diff）</li><li>直したら、同じスクリプト・プレイブックをもう一度流して確かめる</li></ol>'; }}); })();"""


def main():
    out = ["/* =====================================================================",
           "   Sandbox — 障害対応のお題（ネットワークの自動化編：200〜202）：お題 196・198・199 を解答例どおりに仕上げた状態に、問い合わせ 1 件分の障害を入れたテンプレート",
           "   generated by gen_tshoot_auto.py — do not edit by hand",
           "   ===================================================================== */"]
    snaps = {}
    for n in sorted(BASES):
        s = json.load(open(os.path.join(SNAP, "odai%d.json" % n)))
        s.pop("notes", None)
        snaps[str(n)] = s
    out.append("const AUTO_SNAP=%s;" % json.dumps(snaps, ensure_ascii=False, separators=(",", ":")))
    out.append(HEAD)
    rows = []
    for s in SCEN:
        desc = "お題集のお題 %s。%s［お題 %d（%s）の完成形に、この申告の原因となる障害を入れてあります］" % (s["no"], s["ticket"], s["base"], BASES[s["base"]])
        note = ["お題 %s %s" % (s["no"], s["title"]), "障害対応：お題集の「お題 %s」" % s["no"], ""] + s["note"]
        rows.append("{id:%s,name:%s,tag:\"障害対応\",desc:%s,saved:true,tsNo:%s,tsTicket:%s,tsLive:[],\n  build:function(B){ const N=B.net; tsAutoBase(B,%s);\n  %s\n  N.recompute(); },\n  notes:odaiNote(-330,40,%s)}"
                    % (js(s["id"]), js("お題 %s %s（障害あり）" % (s["no"], s["title"])), js(desc), js(s["no"]), js(s["ticket"]), js(str(s["base"])), s["fault"], js(note)))
    out.append("const AUTO_TS=[\n" + ",\n".join(rows) + "\n];")
    out.append("TS_TPL.push.apply(TS_TPL,AUTO_TS); TEMPLATES.push.apply(TEMPLATES,AUTO_TS);")
    p = os.path.join(D, "add_tshoot_auto.js")
    open(p, "w", encoding="utf-8").write("\n".join(out) + "\n")
    print("wrote add_tshoot_auto.js", len(SCEN), "scenarios", os.path.getsize(p), "bytes")


if __name__ == "__main__":
    main()
