/* =====================================================================
   V43 GUI — お題 285〜288「構成をコードにする（自動化トラック）」のテンプレート
     お題 279〜284 のネットワーク（Zabbix・SNMP・syslog は設定済み）に、自動化サーバー AUTO1（10.55.100.30、Ansible と Git）を足す。
     コードにするのは本社のアクセススイッチ HQ-ACC1・HQ-ACC2（データ＝group_vars・host_vars、テンプレート＝templates/access.j2）。
     バックアップ（show running-config）は全 7 台。
   ===================================================================== */
var AUT_IP="10.55.100.30";
var AUT_FILES={
".gitignore":"# コードから作ったファイル（build/）は記録しない\nbuild/\n",
"ansible.cfg":"[defaults]\ninventory = ./inventory.ini\nhost_key_checking = False\n",
"inventory.ini":"[access]\nHQ-ACC1 ansible_host=10.55.99.11\nHQ-ACC2 ansible_host=10.55.99.12\n\n[core]\nHQ-CORE1 ansible_host=10.55.99.2\nHQ-CORE2 ansible_host=10.55.99.3\n\n[router]\nHQ-WAN ansible_host=10.55.255.1\nBR-RTR ansible_host=10.56.255.1\n\n[branch]\nBR-SW ansible_host=10.56.10.2\n\n[cisco:children]\naccess\ncore\nrouter\nbranch\n\n[cisco:vars]\nansible_network_os=cisco.ios.ios\nansible_connection=ansible.netcommon.network_cli\nansible_user=netadmin\nansible_password=Minato#Adm1n\nansible_become=yes\nansible_become_method=enable\nansible_become_password=Minato#En4ble\n",
"backup.yml":"- name: いまの running-config を backup/ に保存する\n  hosts: cisco\n  gather_facts: false\n  tasks:\n    - name: show running-config\n      cisco.ios.ios_command:\n        commands:\n          - show running-config\n      register: run\n\n    - name: 1 台 1 ファイル（名前は毎回同じ）に書く\n      ansible.builtin.copy:\n        content: \"{{ run.stdout[0] }}\\n\"\n        dest: \"{{ playbook_dir }}/backup/{{ inventory_hostname }}.cfg\"\n      delegate_to: localhost\n",
"render.yml":"- name: コードから設定ファイルを作る（機器には触らない）\n  hosts: access\n  gather_facts: false\n  tasks:\n    - name: テンプレートとデータから build/ に書く\n      ansible.builtin.template:\n        src: templates/access.j2\n        dest: \"{{ playbook_dir }}/build/{{ inventory_hostname }}.cfg\"\n      delegate_to: localhost\n",
"deploy.yml":"- name: コードの設定を機器に入れる（足りないものだけ）\n  hosts: access\n  gather_facts: false\n  serial: 1\n  tasks:\n    - name: VLAN（running-config に出ないので、リソースモジュールで）\n      cisco.ios.ios_vlans:\n        config: \"{{ vlans }}\"\n        state: merged\n\n    - name: テンプレートの設定を入れる\n      cisco.ios.ios_config:\n        src: templates/access.j2\n        save_when: modified\n",
"group_vars/access.yml":"# 本社のアクセススイッチ（HQ-ACC1・HQ-ACC2）に共通の値\nvlans:\n  - vlan_id: 10\n    name: USERS\n  - vlan_id: 99\n    name: MGMT\n  - vlan_id: 100\n    name: SERVERS\nuplinks:\n  - name: GigabitEthernet0/1\n    desc: to HQ-CORE1\n  - name: GigabitEthernet0/2\n    desc: to HQ-CORE2\nmgmt_vlan: 99\nmgmt_gw: 10.55.99.1\nntp_server: 10.55.255.1\nsyslog_server: 10.55.100.10\nsnmp_community: \"Minato#Mon\"\nsnmp_manager: 10.55.100.10\n",
"host_vars/HQ-ACC1.yml":"mgmt_ip: 10.55.99.11\nports:\n  - name: FastEthernet0/1\n    desc: PC1\n    vlan: 10\n  - name: FastEthernet0/2\n    desc: PC2\n    vlan: 10\n  - name: FastEthernet0/6\n    desc: DESK (free)\n    vlan: 10\n  - name: FastEthernet0/8\n    desc: ADM1\n    vlan: 99\n",
"host_vars/HQ-ACC2.yml":"mgmt_ip: 10.55.99.12\nports:\n  - name: FastEthernet0/1\n    desc: SRV1\n    vlan: 100\n  - name: FastEthernet0/2\n    desc: ZBX1\n    vlan: 100\n  - name: FastEthernet0/3\n    desc: MAIL1\n    vlan: 100\n  - name: FastEthernet0/4\n    desc: AUTO1\n    vlan: 100\n  - name: FastEthernet0/5\n    desc: PRN1 (MFP)\n    vlan: 10\n",
"templates/access.j2":"hostname {{ inventory_hostname }}\nno ip domain lookup\nip domain name minato.local\nclock timezone JST 9 0\nservice timestamps log datetime msec localtime show-timezone\nservice sequence-numbers\nspanning-tree mode rapid-pvst\n{% for u in uplinks %}\ninterface {{ u.name }}\n description {{ u.desc }}\n switchport mode trunk\n{% endfor %}\n{% for p in ports %}\ninterface {{ p.name }}\n description {{ p.desc }}\n switchport mode access\n switchport access vlan {{ p.vlan }}\n spanning-tree portfast\n{% endfor %}\ninterface Vlan{{ mgmt_vlan }}\n ip address {{ mgmt_ip }} 255.255.255.0\n no shutdown\nip default-gateway {{ mgmt_gw }}\nntp server {{ ntp_server }}\naccess-list 99 permit {{ snmp_manager }}\nsnmp-server community {{ snmp_community }} RO 99\nsnmp-server location Tokyo-HQ\nsnmp-server contact netops@minato.local\nsnmp-server ifindex persist\nlogging buffered 64000 informational\nlogging source-interface Vlan{{ mgmt_vlan }}\nlogging host {{ syslog_server }}\n"};
var AUT_README="ここに、本社のネットワークの設定をコードにして置きます（お題 285）。\n\n機器のログイン：netadmin / Minato#Adm1n（enable は Minato#En4ble）\nAnsible：ansible-core と cisco.ios は入っています。Git も入っています。\n\n作るもの（例）\n  ansible.cfg・inventory.ini … 機器の一覧\n  backup.yml   … 全台の running-config を backup/<ホスト名>.cfg に保存\n  group_vars/access.yml・host_vars/<ホスト名>.yml … アクセススイッチのデータ\n  templates/access.j2 … データから設定を作るテンプレート\n  render.yml   … build/<ホスト名>.cfg を作る（機器には触らない）\n  deploy.yml   … テンプレートの設定を機器に入れる\n";
function autWrite(B,files,base){ const net=B.net, dv=net.dev("auto1"), L=lxOf(dv); Object.keys(files).forEach(function(f){ const p=(base||"/root/netcode")+"/"+f; const D=L.dirs||(L.dirs=[]); let q=lxParent(p); while(q&&q!=="/"&&D.indexOf(q)<0&&!lxIsDir(net,dv,q)){ D.push(q); q=lxParent(q); } lxWrite(net,dv,p,files[f]); }); }
function autBackups(B,ids){ const N=B.net, out={}; N.recompute(); (ids||["wan","core1","core2","acc1","acc2","br","bsw"]).forEach(function(id){ const dv=N.dev(id); const rt=N.r(dv.id), at=rt.cfgAt; rt.cfgAt=null; /* テンプレートを開いたあと（実行時の状態なし）の show running-config と同じ形にする */
    out["backup/"+dv.cfg.host+".cfg"]=runningConfig(N,dv,dv.cfg,true).join("\n").replace(/\n+$/,"")+"\n"; rt.cfgAt=at; }); return out; }
function autBase(B,o){ o=o||{}; const N=B.net; opsBase(B,Object.assign({},OPS_FULL,o.ops||{}));
  B.linux("auto1","AUTO1",420,680,AUT_IP,"255.255.255.0","10.55.100.1"); B.link("acc2","FastEthernet0/4","auto1","Ethernet0"); N.recompute();
  B.lxPkg("auto1",["ansible-core","git"]); lxOf(N.dev("auto1")).cols=["cisco.ios","ansible.netcommon","ansible.utils"];
  B.lx("auto1",["mkdir -p /root/netcode","git config --global user.name netops","git config --global user.email netops@minato.local","git config --global init.defaultBranch main"]);
  if(!o.done){ autWrite(B,{"README.txt":AUT_README}); return; }
  const F=Object.assign({},AUT_FILES,o.files||{}); (o.drop||[]).forEach(function(k){ delete F[k]; }); autWrite(B,F);
  autWrite(B,autBackups(B)); B.lx("auto1",["cd /root/netcode","git init","git add .","git commit -m 'いまの設定と、アクセススイッチのコード（お題 285）'"]); }
function autOk(N,src,ip,port){ N.recompute(); const r=port?N.flow(src,ip2n(ip),port,false):N.ping(src,ip2n(ip),null,false); return !!(r&&r.ok); }
function autRead(N,p){ return lxRead(N,N.dev("auto1"),"/root/netcode/"+p); }
function autIf(N,d,n){ return (N.dev(d).cfg.ifs[n]||{}); }
const AUT_TPL=[
{id:"odai285",name:"お題 285 動いている構成をコードに書き起こす（コードにする前）",tag:"お題",_renum:1,_renum2:1,_renum3:1,_renum4:1,_renum5:1,_renum6:1,_renum7:1,saved:true,
  desc:"お題集のお題 285。本社と支店のネットワーク（お題 279〜284 と同じ）に、自動化サーバー AUTO1（Ansible・Git）を足した状態です。/root/netcode は空です。① 全台の running-config をバックアップして Git に記録 → ② アクセススイッチ 2 台の設定を、データ（group_vars・host_vars）とテンプレート（Jinja2）に書き起こす → ③ コードから作った設定と、機器のいまの設定が同じになるまで直す（render と --check）→ ④ Git に記録。",
  build:function(B){ autBase(B,{}); },
  notes:odaiNote(-320,60,["お題 285 構成をコードに書き起こす","","AUTO1：cd /root/netcode","① inventory.ini・backup.yml","   → backup/ → git commit","② group_vars・host_vars・","   templates/access.j2","③ render.yml・deploy.yml --check","   → changed=0 になるまで直す"])},
{id:"odai286",name:"お題 286 コードから組み直す（交換した HQ-ACC1）",tag:"お題",_renum:1,_renum2:1,_renum3:1,_renum4:1,_renum5:1,_renum6:1,_renum7:1,saved:true,
  desc:"お題集のお題 286。お題 285 のコードは /root/netcode に Git で記録してあります。HQ-ACC1 が壊れたので、新しいスイッチに交換しました（工場出荷の状態。配線は前と同じ）。PC1・PC2・ADM1 は使えません。① コンソールで最小限の設定（管理の IP・ユーザー・SSH）→ ② deploy.yml で残りをコードから入れる → ③ 利用者・監視・バックアップの差分で、前と同じになったか確かめる。",
  build:function(B){ autBase(B,{done:true}); const N=B.net, d=N.dev("acc1"); d.cfg=newCfg(d.type,"Switch"); d.vlans={"1":"default"}; d.start=null; d.opsBlank=true; N.recompute(); },
  notes:odaiNote(-320,60,["お題 286 コードから組み直す","","HQ-ACC1 は工場出荷の状態","① コンソール：hostname・Vlan99・","   ip default-gateway・ユーザー・SSH","② AUTO1：ansible-playbook deploy.yml","   --limit HQ-ACC1","③ PC1 → SRV1・Zabbix・","   backup.yml → git diff"])},
{id:"odai287",name:"お題 287 設定の差分を記録し、変更の前後を比べる",tag:"お題",_renum:1,_renum2:1,_renum3:1,_renum4:1,_renum5:1,_renum6:1,_renum7:1,saved:true,
  desc:"お題集のお題 287。お題 285 のコードとバックアップは Git に記録してあります。① 毎朝のバックアップ（backup.sh と cron）→ ② きのうとの差分（git diff）と、コードとの差分（deploy.yml --check）を見る → ③ 変更の前後の状態（state.yml）を記録して比べる。このテンプレートには、ゆうべ誰かが手で入れた変更が 1 つあります。",
  build:function(B){ autBase(B,{done:true}); B.cli("acc1",["enable","configure terminal","interface FastEthernet0/2"," description TEST"," switchport access vlan 99","end"],"Minato#En4ble"); },
  notes:odaiNote(-320,60,["お題 287 差分を記録し、前後を比べる","","① backup.sh（バックアップ → commit）","   と crontab","② git diff・deploy.yml --check","③ state.yml -e phase=before／after","   → diff -r state/before state/after"])}];
/* 障害対応 288 */
const AUT_TS=[
["1","ADM1 から機器に入れなくなった","ネットワーク担当から：「けさ、HQ-ACC1 のポートの設定を Ansible で流した（l2.yml）。そのあとから、管理用 PC の ADM1 から HQ-CORE1 などに ssh できない。PC1・PC2 は使えている」。作業記録：l2.yml は、ネットで見つけた例をもとに作った（cisco.ios.ios_l2_interfaces、state: overridden）。",
 {files:{"l2.yml":"- name: HQ-ACC1 の利用者のポートをそろえる\n  hosts: HQ-ACC1\n  gather_facts: false\n  tasks:\n    - name: ポートの L2 の設定\n      cisco.ios.ios_l2_interfaces:\n        config:\n          - name: GigabitEthernet0/1\n            mode: trunk\n          - name: GigabitEthernet0/2\n            mode: trunk\n          - name: FastEthernet0/1\n            mode: access\n            access:\n              vlan: 10\n          - name: FastEthernet0/2\n            mode: access\n            access:\n              vlan: 10\n        state: overridden\n"},after:function(B){ B.cli("acc1",["enable","configure terminal","interface FastEthernet0/6"," no switchport mode"," no switchport access vlan","interface FastEthernet0/8"," no switchport mode"," no switchport access vlan","end"],"Minato#En4ble"); }},
 function(N){ const f=autIf(N,"acc1","FastEthernet0/8"), y=autRead(N,"l2.yml")||""; return [["ADM1 → HQ-CORE1（ping）",autOk(N,"adm1","10.55.99.2")],["HQ-ACC1 Fa0/8 が VLAN 99",!!f.sw&&f.sw.acc===99],["l2.yml が overridden のままなら、Fa0/6・Fa0/8 もデータにある",!/overridden/.test(y)||/FastEthernet0\/8/.test(y)&&/FastEthernet0\/6/.test(y)]]; },
 ["ADM1 だけ NG","","HQ-ACC1：show interfaces status","l2.yml の state","→ データにないポートはどうなる？"]],
["2","HQ-ACC2 だけコードが入らない","ネットワーク担当から：「HQ-ACC2 の Fa0/6 に新しいカメラ（CAM1、VLAN 10）をつなぐので、コードに足して deploy.yml を流した。HQ-ACC1 は ok なのに、HQ-ACC2 だけ失敗する」。作業記録：HQ-ACC2 のデータは、きのう別の人が作りなおした（host_vars のファイルを作りなおした）。",
 {drop:["host_vars/HQ-ACC2.yml"],files:{"host_vars/hq-acc2.yml":"mgmt_ip: 10.55.99.12\nports:\n  - name: FastEthernet0/1\n    desc: SRV1\n    vlan: 100\n  - name: FastEthernet0/2\n    desc: ZBX1\n    vlan: 100\n  - name: FastEthernet0/3\n    desc: MAIL1\n    vlan: 100\n  - name: FastEthernet0/4\n    desc: AUTO1\n    vlan: 100\n  - name: FastEthernet0/5\n    desc: PRN1 (MFP)\n    vlan: 10\n  - name: FastEthernet0/6\n    desc: CAM1\n    vlan: 10\n"}},
 function(N){ const f=autIf(N,"acc2","FastEthernet0/6"); return [["host_vars/HQ-ACC2.yml がある（インベントリの名前と同じ）",autRead(N,"host_vars/HQ-ACC2.yml")!=null],["HQ-ACC2 Fa0/6 の説明が CAM1",f.desc==="CAM1"],["HQ-ACC2 Fa0/6 が VLAN 10",!!f.sw&&f.sw.acc===10]]; },
 ["HQ-ACC2 だけ失敗","","失敗のメッセージを読む","ls host_vars/","ansible-inventory --host HQ-ACC2"]],
["3","毎朝の --check で、何も変えていないのに changed","ネットワーク担当から：「毎朝 6:00 に deploy.yml --check（コードと機器の差分の確認）を流している。きのうテンプレートを書きなおしてから、何も変えていないのに 2 台とも changed=1 になる。本当に流すと ok になるが、次の --check でまた changed になる」。作業記録：きのう、templates/access.j2 を、昔の手順書の書き方に合わせて書きなおした。",
 {files:{"templates/access.j2":AUT_FILES["templates/access.j2"].replace("no ip domain lookup\nip domain name minato.local","no ip domain-lookup\nip domain-name minato.local")}},
 function(N){ const t=autRead(N,"templates/access.j2")||""; return [["テンプレートが機器の保存する形（ip domain name）",/^ip domain name /m.test(t)&&!/ip domain-name/.test(t)],["テンプレートが no ip domain lookup",/^no ip domain lookup$/m.test(t)&&!/domain-lookup/.test(t)]]; },
 ["毎回 changed","","ansible-playbook deploy.yml --check -v","→ どの行が「足りない」と出る？","show running-config | include domain"]]];
AUT_TS.forEach(function(x){ const no="288-"+x[0];
  AUT_TPL.push({id:"ts288_"+x[0],name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",_renum:1,_renum2:1,_renum3:1,_renum4:1,_renum5:1,_renum6:1,_renum7:1,saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsCheck:x[4],
    desc:"お題集のお題 "+no+"。"+x[2]+"［お題 285 のコード（/root/netcode）を Git に記録した形に、この申告の原因となる障害を入れてあります］",
    build:function(B){ autBase(B,{done:true,files:x[3].files,drop:x[3].drop}); if(x[3].after) x[3].after(B); },
    notes:odaiNote(-320,80,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[5]))}); });
TS_TPL.push.apply(TS_TPL,AUT_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,AUT_TPL);
